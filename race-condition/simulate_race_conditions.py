import psycopg
import threading
from collections import Counter

conn_params = {
    "host": "localhost",
    "port": 5432,
    "dbname": "testdb",
    "user": "testuser",
    "password": "testpass"
}

use_lock = True
# use_lock = False

def try_update(new_value):
    with psycopg.connect(**conn_params) as conn:
        with conn.transaction():
            with conn.cursor() as cur:
                if not use_lock:
                    cur.execute("SELECT max_bid_amount FROM auction WHERE id = %s", (1,))
                else:
                    cur.execute("SELECT max_bid_amount FROM auction WHERE id = %s FOR UPDATE", (1,))

                current_max = cur.fetchone()[0]
                
                # Longer sleep to make race condition more likely
                cur.execute("SELECT pg_sleep(0.001)")
                
                valid_bid = new_value > current_max  # Use > not >=
                cur.execute("INSERT INTO bid (amount, valid_bid) VALUES (%s, %s)",
                    (new_value, valid_bid))
                
                if valid_bid: 
                    cur.execute(
                        "UPDATE auction SET max_bid_amount = %s WHERE id = 1;",
                        (new_value,)
                    )

final_max_bid_distr = Counter()
num_runs = 200

for i in range(num_runs):
    print(".", end="", flush=True)
    # Reset table
    with psycopg.connect(**conn_params) as conn:
        with conn.cursor() as cur:
            cur.execute("DELETE FROM bid;")
            cur.execute("DELETE FROM auction;")
            cur.execute("INSERT INTO auction (id, max_bid_amount) VALUES (1, 10);")
            conn.commit()

    # Run concurrent updates with bids less than initial max
    t1 = threading.Thread(target=try_update, args=(12,))  # Should be valid
    t2 = threading.Thread(target=try_update, args=(11,))  # Should be valid
    t1.start()
    t2.start()
    t1.join()
    t2.join()

    # Check if either was incorrectly marked invalid
    with psycopg.connect(**conn_params) as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT COUNT(*) FROM bid WHERE amount = 11 and valid_bid = true;")
            # cur.execute("SELECT max_bid_amount FROM auction WHERE id = 1;")
            eleven_was_valid_bid = cur.fetchone()
            # print("eleven_was_valid_bid: ", eleven_was_valid_bid)

            cur.execute("SELECT max_bid_amount FROM auction where id = 1")
            final_max_bid = cur.fetchone()
            # print("final_max_bid: ", final_max_bid)


            final_max_bid_distr[final_max_bid] += 1

print("==== Distribution ====")
print(f"num_runs={num_runs}")
print(final_max_bid_distr)

# print(f"\nRace conditions detected: {num_invalid} out of {num_runs}")
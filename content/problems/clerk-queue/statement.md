# Clerk Queue

At the barn shop there is a single clerk who can serve only one customer at a time. There are N customers. Customer i walks in at minute `a_i` and needs `d_i` minutes at the counter.

The clerk always serves customers in the order they arrived, the earliest arrival first. A customer's service starts as soon as both things are true: the customer has arrived, and the clerk has finished with the previous customer. Then it runs for `d_i` minutes without a break. If the clerk is free and nobody is waiting, he just waits for the next customer.

The customers are listed in the input in a random order, not sorted by arrival time. The clerk starts the day at minute 0.

**Task:** print the minute at which the last customer is finished.

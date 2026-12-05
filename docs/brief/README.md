# Original brief (written before the rename)

These files call the product **Mudre**. The product is now **Pinocchio**. Everything else in them still holds: the threat model, the judge Q&A and the acceptance tests.

The seal's internal format strings stay as they are, because they are inside the signed bytes and `reference/test-vectors.json`:
- the domain-separation prefix `MUDRE1:`
- the seal prefix `M1.`

Never change them. Call the format "seal v1".

# Case: The Search That Slowed Down as It Grew

**Client:** Aarogya Hospitals: four sites, about 1,200 clinical staff, in Kavach General Insurance's cashless network
(Session 5). Dr Farah Siddiqui, clinical informatics lead, asked Meera's team for help.

## Situation

The patient-document portal returned results in under a second when it launched. As the archive grew past
**two million documents**, common searches slowed to **three times** their original response time, and started returning
irrelevant matches on common terms, such as a patient's surname. **No one on staff now trusts the feature to be fixed.**

## Complication

The data model and retrieval approach were proposed by the vendor's AI assistant and tested only against a sample of
**5,000 documents**. The indexing strategy that worked in the demo degrades past two million. Nobody can say whether the
index structure, the query itself or the retrieval ranking is responsible. Help-desk tickets have roughly tripled, and
the same design is about to be copied into the next feature.

## What good looks like (the expected outcome)

- A reworked index and retrieval ranking that brings query response back **under one second at two million documents**.
- An evidence-based attribution of the slowdown to a specific component.
- A documented trade-off: index size versus query speed.
- A load-tested search feature that won't repeat this failure at the next order of magnitude.

## What you have

| File | What it is |
| --- | --- |
| `docs/s8/proposal.md` | The assistant's proposal: API, data model, query and ranking, with its own test results |
| `src/` | The code the proposal describes |
| `docs/s8/bench-queries.txt` | 60 searches recorded from the portal (synthetic names) |
| `docs/s8/judgements.yaml` | 20 judged queries from Dr Siddiqui's team (protected) |
| `npm run seed` | A synthetic archive: 2,000,000 documents (or `--docs 5000`, the vendor's sample). No real patient data |

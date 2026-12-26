# Test scenarios (MOCK_EXTRACTION=true)

The mock picks data from the file name. Upload any small PDF/PNG/JPG, renamed, in this order.
Use a different file each time (same bytes = file duplicate).

| File name | Scenario | Expected |
|---|---|---|
| clean.pdf | Clean invoice | READY, 100 |
| mismatch.pdf | Total does not add up | FLAGGED, TOTAL_MATH |
| clean-copy.pdf | Same vendor and number | FLAGGED, DUPLICATE_INVOICE |
| typo.pdf | OCR typo (1O42) | FLAGGED, FUZZY_DUPLICATE |
| lowconf.pdf | No PO, low confidence | NEEDS_REVIEW |
| credit.pdf | Credit note | NEEDS_REVIEW, NON_POSITIVE_TOTAL |

Also upload clean.pdf twice for DUPLICATE_FILE.
For real extraction set MOCK_EXTRACTION=false and ANTHROPIC_API_KEY.

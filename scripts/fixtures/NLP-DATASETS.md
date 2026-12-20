# NLP fixture provenance

Public sources verified on 2026-12-16. UCI identifies both datasets as [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/). Retain attribution and original README notices when redistributing. Model terms may still reveal training information; public availability does not make arbitrary user text anonymous.

| Included CSV | Attribution and source | Changes |
| --- | --- | --- |
| uci-sms.csv | Almeida, T. and Hidalgo, J. (2011), [SMS Spam Collection](https://archive.ics.uci.edu/dataset/228/sms+spam+collection), [DOI 10.24432/C5CC84](https://doi.org/10.24432/C5CC84) | Original `SMSSpamCollection` tab-separated label/text converted to UTF-8 quoted CSV with text,label headers; no document sampling, relabeling or text cleaning. Actual downloaded file has 5,574 records. Copyright and original warranty/liability notices are preserved in `uci-sms-original-readme.txt`. |
| uci-sentiment.csv | Kotzias, D. (2015), [Sentiment Labelled Sentences](https://archive.ics.uci.edu/dataset/331/sentiment+labelled+sentences), [DOI 10.24432/C57604](https://doi.org/10.24432/C57604), associated paper by Kotzias, Denil, de Freitas and Smyth, *From Group to Individual Labels Using Deep Features*, KDD 2015 | Amazon cells subset only, all 1,000 lines; last-tab text/score split converted to quoted CSV, 1→positive, 0→negative. Yelp and IMDB are not redistributed here. Original README retained. |

`node scripts/download-nlp-fixtures.mjs` reproduces downloads and conversion using exact archive members; it ignores Mac metadata and never executes source content. See that script for primary archive URLs. It is optional developer tooling, not an application network dependency. Hashes and actual row counts accompany the phase verification evidence.

The evaluation protocol explicitly excludes **all** rows in normalized-text groups having conflicting labels, with excluded indices recorded in reference evidence. This is an explicit test protocol, not an automatic application conflict resolution. Retained duplicates remain grouped. The application requires a user's correction/exclusion decision before preparing conflicting documents.

`nlp-fixtures.mjs` generates project-authored spam-like, sentiment-like, three-topic and multilingual fixtures with unique document/source identities. Their perfect separability demonstrates pipeline correctness, not real-world sentiment/spam accuracy. English/French optional function-word lists in `tokenization.ts` are short project-authored source code, not copied third-party word-list datasets; no separate external list license applies. Negation is retained. Arabic-script/emoji examples verify Unicode processing and equivalence; they do not establish Derja classification quality.

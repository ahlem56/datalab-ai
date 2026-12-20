# Regression reference data

Both CSVs are redistributed under [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/). Attribution and changes follow. They are public reference fixtures, not private project data. No source spreadsheet executes in DataLab.

| CSV | Attribution / source | Conversion and use |
| --- | --- | --- |
| uci-housing.csv | I-Cheng Yeh (2018), [Real Estate Valuation, UCI](https://archive.ics.uci.edu/dataset/477/real+estate+valuation), DOI [10.24432/C5J30W](https://doi.org/10.24432/C5J30W) | 414 observations; spreadsheet values converted to CSV, headers renamed to ASCII. Target price_per_unit_area is 10,000 New Taiwan dollars per ping. Exclude row_id and transaction_date; select house_age, distance_to_mrt, stores, latitude, longitude. Random split is not a future-price forecasting validation. |
| uci-energy.csv | A. Tsanas and A. Xifara (2012), [Energy Efficiency, UCI](https://archive.ics.uci.edu/dataset/242/energy+efficiency), DOI [10.24432/C51307](https://doi.org/10.24432/C51307) | 768 simulated building configurations, not measurements from physical buildings. Spreadsheet values converted to CSV, headers renamed to ASCII. Select the eight X features, target heating_load, exclude cooling_load (another outcome). Leave unit blank unless its definition has been independently established. |

Downloads used: `https://archive.ics.uci.edu/static/public/477/real+estate+valuation+data+set.zip` and `https://archive.ics.uci.edu/static/public/242/energy+efficiency.zip`. The conversion reads `xl/sharedStrings.xml` and `xl/worksheets/sheet1.xml` with .NET ZIP/XML, resolves shared-string cells, skips the header and blank rows, retains all rows with respectively 8 and 10 values, renames headers and writes UTF-8 comma-separated decimal-point CSV. No rows were sampled or imputed. Native tests verify row counts; fixture hashes are recorded in the implementation verification evidence.

`regression-fixtures.mjs` generates project-authored deterministic synthetic linear, correlated, mixed and nonlinear fixtures. Their accuracy is mathematical/test evidence only. Public fixtures have different provenance and are reported separately.

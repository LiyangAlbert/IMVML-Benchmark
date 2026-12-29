# iMVML-Bench

**Incomplete Multi-View Multi-Label Learning**

[Browse datasets](https://liyangalbert.github.io/IMVML-Benchmark/) · [Download script](https://github.com/LiyangAlbert/IMVML-Benchmark/releases/download/datasets-v1.1/imvml-bench-cli.zip) · [Data release](https://github.com/LiyangAlbert/IMVML-Benchmark/releases/tag/datasets-v1.1) · [File manifest](docs/datasets.json)

Six datasets with precomputed features, binary labels and **552 fixed splits**. Each dataset includes 92 splits across 26 combinations of missing training labels and missing views.

## Datasets

| Dataset | Samples | Views | Labels | Train / Val / Test | Features (.mat) | Index (.zip) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [Corel5k](https://liyangalbert.github.io/IMVML-Benchmark/?dataset=corel5k) | 4,999 | 6 | 260 | 3,399 / 600 / 1,000 | [26.1 MiB](https://github.com/LiyangAlbert/IMVML-Benchmark/releases/download/datasets-v1.0/corel5k_six_view.mat) | [18.4 MiB](https://github.com/LiyangAlbert/IMVML-Benchmark/releases/download/datasets-v1.1/corel5k-index.zip) |
| [Pascal07](https://liyangalbert.github.io/IMVML-Benchmark/?dataset=pascal07) | 9,963 | 6 | 20 | 6,774 / 1,196 / 1,993 | [66.9 MiB](https://github.com/LiyangAlbert/IMVML-Benchmark/releases/download/datasets-v1.0/pascal07_six_view.mat) | [5.9 MiB](https://github.com/LiyangAlbert/IMVML-Benchmark/releases/download/datasets-v1.1/pascal07-index.zip) |
| [MIRFlickr](https://liyangalbert.github.io/IMVML-Benchmark/?dataset=mirflickr) | 25,000 | 6 | 38 | 17,000 / 3,000 / 5,000 | [179.6 MiB](https://github.com/LiyangAlbert/IMVML-Benchmark/releases/download/datasets-v1.0/mirflickr_six_view.mat) | [20.4 MiB](https://github.com/LiyangAlbert/IMVML-Benchmark/releases/download/datasets-v1.1/mirflickr-index.zip) |
| [OBJECT](https://liyangalbert.github.io/IMVML-Benchmark/?dataset=object) | 6,047 | 5 | 31 | 4,111 / 726 / 1,210 | [24.8 MiB](https://github.com/LiyangAlbert/IMVML-Benchmark/releases/download/datasets-v1.0/object.mat) | [4.4 MiB](https://github.com/LiyangAlbert/IMVML-Benchmark/releases/download/datasets-v1.1/object-index.zip) |
| [ESPGame](https://liyangalbert.github.io/IMVML-Benchmark/?dataset=espgame) | 20,770 | 6 | 268 | 14,123 / 2,493 / 4,154 | [106.2 MiB](https://github.com/LiyangAlbert/IMVML-Benchmark/releases/download/datasets-v1.1/espgame_six_view.mat) | [77.9 MiB](https://github.com/LiyangAlbert/IMVML-Benchmark/releases/download/datasets-v1.1/espgame-index.zip) |
| [IAPRTC12](https://liyangalbert.github.io/IMVML-Benchmark/?dataset=iaprtc12) | 19,627 | 6 | 291 | 13,345 / 2,356 / 3,926 | [123.3 MiB](https://github.com/LiyangAlbert/IMVML-Benchmark/releases/download/datasets-v1.1/iaprtc12_six_view.mat) | [79.4 MiB](https://github.com/LiyangAlbert/IMVML-Benchmark/releases/download/datasets-v1.1/iaprtc12-index.zip) |

For manual setup, save the feature MAT file in `data/` and extract the Index ZIP at the project root. Each ZIP contains all 92 splits for one dataset under `Index/<stem>/`.

## Download with Python

Extract the [Python CLI](https://github.com/LiyangAlbert/IMVML-Benchmark/releases/download/datasets-v1.1/imvml-bench-cli.zip) and open a terminal in the folder containing `download.py`. Keep `docs/datasets.json` in its original location. The script uses only the Python 3.9+ standard library.

The following command downloads Corel5k features and one split with 50% missing labels and 50% missing views.

```bash
python download.py --dataset corel5k --label-missing-rate 0.5 --feature-missing-rate 0.5 --seed 1
```

Specify both rates and a seed for a single split. With `--seed 1` alone, the script selects all 26 rate combinations for that seed.

| Selection | Command |
| --- | --- |
| List datasets, rates and seeds | `python download.py --list` |
| Features only | `python download.py --dataset pascal07 --only data` |
| One split with no missing entries | `python download.py --dataset espgame --only index --label-missing-rate 0 --feature-missing-rate 0 --seed 10` |
| Two datasets in an existing project | `python download.py --dataset iaprtc12 object --output ../LGRL` |
| Preview all files | `python download.py --all --dry-run` |
| All 558 MAT files | `python download.py --all` |

On the first request for a missing split, the script downloads and caches the dataset’s full ZIP in `Index/<stem>/`. It extracts only the requested files. Rerun a command to resume interrupted transfers. The script checks SHA-256, skips matching files and verifies replacements before overwriting existing files. Use a separate `--output` directory to preserve local edits.

## Missing rates and seeds

Each rate is a target fraction. The label rate applies to training labels. The feature rate applies to views in all three partitions.

| Label missing rate | Available feature missing rates |
| ---: | --- |
| 0 | 0, 0.5 |
| 0.1 | 0.1, 0.3, 0.5, 0.7 |
| 0.3 | 0.1, 0.3, 0.5, 0.7, 0.9 |
| 0.5 | 0, 0.1, 0.3, 0.5, 0.7, 0.9 |
| 0.7 | 0.1, 0.3, 0.5, 0.7, 0.9 |
| 0.9 | 0.3, 0.5, 0.7, 0.9 |

The pairs `(0, 0)` and `(0.5, 0.5)` have seeds **1–10**. The other 24 pairs have seeds **1–3**.

## File format

```text
data/<stem>.mat
Index/<stem>/<stem>_label_missing_rate_<lmr>_feature_missing_rate_<fmr>_seed_<seed>.mat
```

Dataset stems in table order are `corel5k_six_view`, `pascal07_six_view`, `mirflickr_six_view`, `object`, `espgame_six_view`, `iaprtc12_six_view`.

| MAT variable | Meaning |
| --- | --- |
| `X`, `label` | A cell array of sample-by-feature matrices and a binary sample-by-label matrix |
| `train_indices`, `val_indices`, `test_indices` | Zero-based sample indices. Add 1 when indexing in MATLAB. |
| `mask_train`, `mask_val`, `mask_test` | View availability in partition order. 1 means observed. |
| `label_M` | Training label availability in train-index order. 1 means observed. |

Each split covers every sample exactly once. Every sample retains at least one view. Keep the original row order, including rows with no positive labels. Use only observed training labels for fitting and reserve the test set for final evaluation.

## Example · LGRL on Corel5k

[LGRL (ICML 2026)](https://github.com/LiyangAlbert/LGRL) includes Corel5k features and the split used below. Run these commands in a fresh Python 3.10+ environment. Both missing rates default to 0.5.

```bash
git clone https://github.com/LiyangAlbert/LGRL.git
cd LGRL
python -m pip install -r requirements.txt
python train.py --dataset corel5k_six_view --seed 1
python evaluate.py --dataset corel5k_six_view --seed 1
```

See the [data loader](https://github.com/LiyangAlbert/LGRL/blob/main/MLdateset.py) for the input format and the [paper](https://proceedings.mlr.press/v306/li26cg.html) for the method.

## Attribution and licensing

Please cite the original datasets and any methods you use. For reproducibility, report the [data release](https://github.com/LiyangAlbert/IMVML-Benchmark/releases/tag/datasets-v1.1), dataset, missing rates and seeds.

The [MIT license](LICENSE) covers the repository code. The datasets and derived features remain subject to their original terms and are provided for academic research only. Contact the original rights holders about redistribution or commercial use. The bundled Inter font is distributed under the [SIL Open Font License](docs/fonts/OFL.txt).

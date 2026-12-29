# iMVML-Bench

**Incomplete Multi-View Multi-Label Learning**

[Browse datasets](https://liyangalbert.github.io/IMVML-Benchmark/) · [Download script](https://github.com/LiyangAlbert/IMVML-Benchmark/releases/download/datasets-v1.0/imvml-bench-cli.zip) · [Data release](https://github.com/LiyangAlbert/IMVML-Benchmark/releases/tag/datasets-v1.0) · [File manifest](docs/datasets.json)

Four datasets with precomputed features, binary labels and reproducible splits for incomplete multi-view multi-label classification. Each dataset has three fixed splits with target missing rates of 50% for views and 50% for training labels.

## Datasets

| Dataset | Samples | Views | Labels | Train / Val / Test | Features | Index · 3 seeds |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [Corel5k](https://liyangalbert.github.io/IMVML-Benchmark/?dataset=corel5k) | 4,999 | 6 | 260 | 3,399 / 600 / 1,000 | [26.1 MiB](https://github.com/LiyangAlbert/IMVML-Benchmark/releases/download/datasets-v1.0/corel5k_six_view.mat) | [ZIP](https://github.com/LiyangAlbert/IMVML-Benchmark/releases/download/datasets-v1.0/corel5k-index.zip) |
| [Pascal07](https://liyangalbert.github.io/IMVML-Benchmark/?dataset=pascal07) | 9,963 | 6 | 20 | 6,774 / 1,196 / 1,993 | [66.9 MiB](https://github.com/LiyangAlbert/IMVML-Benchmark/releases/download/datasets-v1.0/pascal07_six_view.mat) | [ZIP](https://github.com/LiyangAlbert/IMVML-Benchmark/releases/download/datasets-v1.0/pascal07-index.zip) |
| [MIRFlickr](https://liyangalbert.github.io/IMVML-Benchmark/?dataset=mirflickr) | 25,000 | 6 | 38 | 17,000 / 3,000 / 5,000 | [179.6 MiB](https://github.com/LiyangAlbert/IMVML-Benchmark/releases/download/datasets-v1.0/mirflickr_six_view.mat) | [ZIP](https://github.com/LiyangAlbert/IMVML-Benchmark/releases/download/datasets-v1.0/mirflickr-index.zip) |
| [OBJECT](https://liyangalbert.github.io/IMVML-Benchmark/?dataset=object) | 6,047 | 5 | 31 | 4,111 / 726 / 1,210 | [24.8 MiB](https://github.com/LiyangAlbert/IMVML-Benchmark/releases/download/datasets-v1.0/object.mat) | [ZIP](https://github.com/LiyangAlbert/IMVML-Benchmark/releases/download/datasets-v1.0/object-index.zip) |

For manual setup, save the feature MAT file in `data/` and extract the Index ZIP at the project root. To download a single split, [select its seed on the website](https://liyangalbert.github.io/IMVML-Benchmark/?dataset=corel5k&seed=1) and click **Index**.

## Download with Python

[Download the 5.4 KiB ZIP](https://github.com/LiyangAlbert/IMVML-Benchmark/releases/download/datasets-v1.0/imvml-bench-cli.zip), extract it and open a terminal in the folder containing `download.py`. Keep `docs/datasets.json` alongside the script in its original directory. Python 3.9+ is sufficient.

```bash
python download.py --list
python download.py --dataset corel5k --seed 1
```

The second command downloads the Corel5k features and the first split. Omit `--seed` to get all three splits.

| Selection | Command |
| --- | --- |
| Features only | `python download.py --dataset pascal07 --only data` |
| One Index file | `python download.py --dataset mirflickr --only index --seed 2` |
| Two datasets in an existing project | `python download.py --dataset corel5k object --output ../LGRL` |
| Preview all files | `python download.py --all --dry-run` |
| All 16 MAT files (342.05 MiB) | `python download.py --all` |

Rerun a command to resume an interrupted transfer. The script verifies SHA-256 and skips matching files. It replaces mismatched files only after verifying the new copy. Choose a separate `--output` directory if you have edited local data. The original OBJECT paths remain available for existing users.

## File format

```text
data/<stem>.mat
Index/<stem>/<stem>_label_missing_rate_0.5_feature_missing_rate_0.5_seed_<seed>.mat
```

The stems are `corel5k_six_view`, `pascal07_six_view`, `mirflickr_six_view` and `object`. The seeds are 1, 2 and 3.

| MAT variable | Meaning |
| --- | --- |
| `X`, `label` | A cell array of sample-by-feature matrices and a binary sample-by-label matrix |
| `train_indices`, `val_indices`, `test_indices` | Zero-based sample indices. Add 1 when indexing in MATLAB. |
| `mask_train`, `mask_val`, `mask_test` | View availability in the corresponding partition order. 1 means observed. |
| `label_M` | Training label availability in train-index order. 1 means observed. |

Each split covers every sample exactly once. Every sample retains at least one view. Keep the original row order, including 7 rows in Corel5k and 419 in MIRFlickr with no positive labels. Use only observed training labels for fitting and reserve the test set for final evaluation.

The [LGRL data loader](https://github.com/LiyangAlbert/LGRL/blob/main/MLdateset.py) reads all twelve splits. See [LGRL (ICML 2026)](https://github.com/LiyangAlbert/LGRL) for a complete training and evaluation example and the [paper](https://proceedings.mlr.press/v306/li26cg.html) for the method.

## Attribution and licensing

Please cite the original datasets and any methods you use. For reproducibility, report the [data release](https://github.com/LiyangAlbert/IMVML-Benchmark/releases/tag/datasets-v1.0), dataset, missing rates and seeds.

The [MIT license](LICENSE) covers the repository code. The datasets and derived features remain subject to their original terms and are provided for academic research only. Contact the original rights holders about redistribution or commercial use. The bundled Inter font is distributed under the [SIL Open Font License](docs/fonts/OFL.txt).

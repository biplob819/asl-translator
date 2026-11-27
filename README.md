# ASL Translator

A web app that turns American Sign Language into text and speech from a webcam, for Deaf and hard-of-hearing signers talking with people who don't sign, and for people learning ASL.

MediaPipe finds hand and body landmarks in the browser, so video never leaves the device. A FastAPI server classifies the landmarks with two small models: a Random Forest for the fingerspelling alphabet and a bidirectional LSTM with attention for 250 common signs. Conversation mode switches between them by hand motion. Recognised text is spoken with the Web Speech API, optionally translated into Spanish, Hindi, French or German first.

Case study: [biplob819.github.io/projects/asl-translator](https://biplob819.github.io/projects/asl-translator/)

![Architecture](docs/assets/architecture.svg)

![Data flow](docs/assets/dataflow.svg)

## Results

From [metrics.md](metrics.md), offline test sets:

| Model | Result | Target |
|---|---|---|
| Fingerspelling (Random Forest, 63 landmark features) | 98.0% accuracy; 99.6% on a 1,300-sample golden set; 5-fold CV 98.01% ± 0.28%; worst class 94.0% (M) | ≥ 95% |
| Fingerspelling inference | about 25 ms average | < 10 ms p95 (missed) |
| Word recognition (BiLSTM + attention, 250 signs) | 83.8% top-1 | ≥ 80% |
| Word inference | 0.42 ms mean; 114.8 KB ONNX model, 823K parameters | < 50 ms p95 |

Limits:
- Word accuracy was never tested on unseen signers: the PopSign data has no participant IDs, so signer-independent accuracy is N/A.
- Word top-5 and worst-class accuracy are not measured yet.
- No accuracy from live webcam use is published; all figures above come from offline test sets.

## Run it

Trained models are not in the repo (`*.joblib` and `*.onnx` are gitignored). Train them first:

```bash
cd backend
pip install -r requirements.txt -r requirements-train.txt

# Fingerspelling (needs Kaggle credentials at ~/.kaggle/kaggle.json)
python training/download_dataset.py
python training/extract_landmarks.py
python training/train_fingerspelling.py

# Words: put the PopSign gislr-mean-agg.zip and sign_to_prediction_index_map.json
# in training/datasets/popsign/, then
python training/train_word_lstm.py
```

Then start everything with Docker (the backend image copies the trained `backend/models/`):

```bash
docker compose up --build
```

Open http://localhost:3000. Step-by-step local setup without Docker is in [USER_GUIDE.md](USER_GUIDE.md#developer-guide).

## Privacy

Video and landmarks stay on your machine. The one external call is translation: when the speech language is not English, the recognised text is sent to the free MyMemory API. See [permissions.md](permissions.md).

## Docs

- [spec.md](spec.md): product and technical spec
- [features.md](features.md): the 28 features
- [metrics.md](metrics.md): model and test metrics
- [REFACTOR.md](REFACTOR.md): production refactor, before and after
- [lessons.md](lessons.md): what I learned
- [USER_GUIDE.md](USER_GUIDE.md): user and developer guide

## Datasets

- [ASL Alphabet](https://www.kaggle.com/datasets/grassknoted/asl-alphabet) (Kaggle) for fingerspelling
- PopSign ASL v1.0, in its gislr-mean-agg form, for words

## License

MIT, see [LICENSE](LICENSE). The datasets keep their own licences.

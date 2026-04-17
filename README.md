# ⚡ NeuroViz — Interactive ML/DL Visualizer

A stunning, fully interactive web platform to **visualise and learn** Machine Learning and Deep Learning concepts — with live formula rendering, drag-and-drop interactions, and real-time animations.

🌐 **Live Demo:** [neuroviz.vercel.app](https://vercel.app)

---

## 🧠 20 Interactive Labs

| Category | Labs |
|---|---|
| **Foundations** | Perceptron, Backpropagation, Loss Functions |
| **Neural Architectures** | ANN, CNN, RNN, LSTM, GRU, Autoencoder, GAN, Transformer/Attention |
| **Training Mechanics** | Activation Functions, Optimizers, Overfitting/Underfitting, Dropout & BatchNorm, L1/L2 Regularization |
| **Classical ML** | SVM, K-Means, Random Forest, PCA |

## 🎯 Key Features

- 🖱️ **Drag inputs & weights** on the Perceptron — formulas update live
- 🖼️ **Drag a kernel** across an image in the CNN lab — watch the feature map build
- 🏁 **Watch SGD, Adam & RMSProp race** to the minimum on a loss landscape
- 📊 **Slide polynomial degree** — see overfitting and underfitting happen in real time
- 🎯 **Click tokens** in the Transformer lab — see attention heatmap update
- 🎨 **Watch GAN distributions converge** as Generator fools the Discriminator
- 📐 **KaTeX-rendered formulas** update live with every interaction

## 🛠️ Tech Stack

- Pure **HTML5 + Vanilla JavaScript** — no frameworks, no build step
- **Canvas API** for all network drawings and animations
- **KaTeX** for beautiful live math formula rendering
- **Google Fonts** (Space Grotesk + Inter) for premium typography

## 🚀 Run Locally

```bash
# Just open index.html in any browser, or use a simple server:
python -m http.server 5500
# Then visit http://localhost:5500
```

No dependencies to install. No build step. Open and go.

---

Made with ❤️ for ML/DL learners everywhere.

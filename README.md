# Cloud-Optima: AIOps FYP Prototype

**Status**: Phase 1 / Minimum Viable Product (MVP)  
**Goal**: A functional proof-of-concept for autonomous cloud resource management, designed to secure funding for further development and high-end enhancements.

---

## 🚀 Overview
Cloud-Optima is a simplified AIOps (Artificial Intelligence for IT Operations) framework. It demonstrates how a basic Reinforcement Learning agent can monitor cloud infrastructure (AWS & Azure) and make autonomous scaling decisions to optimize cost and performance.

### **Core Concept**
The system acts as a "smart loop":
1.  **Monitor**: Fetches CPU metrics (or simulates them for a credential-free demo).
2.  **Decide**: A Reinforcement Learning agent (Q-Learning) chooses the best action (UP, DOWN, or HOLD) based on historical performance.
3.  **Act**: Executes scaling commands across AWS EC2 and Azure VMs via their respective SDKs.

---

## 🛠 Simple Tech Stack
-   **Language**: Python 3.x (Clean, readable logic for FYP presentation)
-   **AI Logic**: Basic Q-Learning (State-Action-Reward loop)
-   **Database**: PostgreSQL 13 (Metric and Decision logging)
-   **Web Dashboard**: Flask (Simple real-time visualization)
-   **Cloud SDKs**: Boto3 (AWS), Azure SDK for Python
-   **Containerization**: Docker Compose (One-command setup)

---

## 📂 Project Structure
```text
cloud_optima/
├── src/
│   ├── templates/          # Simple HTML Dashboard
│   ├── database.py         # DB connection & logging
│   ├── logic.py            # Simple RL Q-Learning logic
│   ├── cloud_actions.py    # Direct AWS/Azure scaling functions
│   ├── monitor.py          # Main monitoring & decision loop
│   ├── web_app.py          # Flask API & Dashboard server
│   └── __init__.py
├── Dockerfile              # Python environment setup
├── docker-compose.yml      # DB + App orchestration
├── requirements.txt        # Minimal dependencies
└── README.md               # Prototype documentation
```

---

## 🏃 Quick Start (Demo Mode)
You can run the entire project in **Demo Mode** without needing any cloud credentials. The system will simulate CPU load and show the AI learning.

1.  **Start with Docker**:
    ```bash
    docker-compose up --build
    ```
2.  **View Dashboard**:
    Open `http://localhost:5000` to see real-time metrics and AI decisions.
3.  **Check Terminal**:
    The terminal will show the "AI Learning" logs in real-time.

---

## 📈 Roadmap for Future Funding
Once the Phase 1 prototype is validated, we plan to seek funding for:
-   **Advanced AI**: Moving from basic Q-Learning to Deep Q-Networks (DQN).
-   **Predictive Analytics**: Forecasting traffic spikes before they happen.
-   **Enterprise UI**: A React-based real-time analytics dashboard.
-   **Auto-Healing**: Detecting and fixing server errors automatically.

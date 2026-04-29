# Cloud-Optima: AI-Driven Cloud Resource Manager

<div align="center">

![Status Badge](https://img.shields.io/badge/status-MVP%2FProduction--Ready-green)
![Python Version](https://img.shields.io/badge/python-3.8%2B-blue)
![License](https://img.shields.io/badge/license-MIT-blue)
![Docker](https://img.shields.io/badge/docker-yes-blue)

**An intelligent AIOps platform that uses Reinforcement Learning to autonomously optimize cloud infrastructure scaling across AWS and Azure.**

[Features](#-features) • [Quick Start](#-quick-start) • [Architecture](#-architecture) • [Documentation](#-documentation)

</div>

---

## 📋 Overview

Cloud-Optima is an **AIOps (Artificial Intelligence for IT Operations)** framework that demonstrates how Reinforcement Learning can intelligently manage cloud infrastructure. The system continuously monitors CPU metrics, learns optimal scaling patterns, and automatically adjusts resources to balance cost and performance.

### **Key Innovation**
Rather than using static scaling rules, Cloud-Optima employs a **Q-Learning agent** that learns the relationship between system load and optimal scaling decisions, adapting over time to your unique workload patterns.

---

## 🎯 Problem Statement

Organizations face critical challenges in cloud infrastructure management:

- **Over-provisioning**: Paying for unused resources to prevent downtime
- **Under-provisioning**: Poor user experience when demand spikes
- **Manual scaling**: Delayed response to traffic changes
- **Multi-cloud complexity**: Managing different APIs across AWS and Azure
- **High OpEx**: Lack of cost optimization strategies

**Cloud-Optima solves these by automating intelligent scaling decisions.**

---

## ✨ Features

### Core Capabilities
- ✅ **Autonomous Scaling**: AI-driven horizontal and vertical scaling decisions
- ✅ **Multi-Cloud Support**: Integrated adapters for AWS EC2 and Azure VMs
- ✅ **Reinforcement Learning**: Q-Learning agent that optimizes policies over time
- ✅ **Real-Time Dashboard**: Modern React UI with live metrics visualization
- ✅ **Simulation Mode**: Test without cloud credentials or costs
- ✅ **On-Premise Monitoring**: Direct system metrics via `psutil`
- ✅ **Historical Audit Log**: Full tracking of decisions and their impact
- ✅ **Manual Override**: Admin control to intervene when needed
- ✅ **REST API**: Complete API for integration and automation

### Tech Stack
| Component | Technology |
|-----------|-----------|
| **Backend** | Python 3.x, Flask |
| **Frontend** | React 18+, Vite, Axios |
| **Database** | PostgreSQL 15 |
| **AI/ML** | Q-Learning (Reinforcement Learning) |
| **Cloud SDKs** | Boto3 (AWS), Azure SDK for Python |
| **Containerization** | Docker & Docker Compose |
| **Web Server** | Nginx (Frontend) |

---

## 🚀 Quick Start

### Prerequisites
- Docker & Docker Compose installed
- (Optional) AWS/Azure credentials for real cloud integration

### Installation & Running

#### **Option 1: Docker Compose (Recommended)**
```bash
# Clone the repository
git clone https://github.com/yourusername/cloud-optima.git
cd cloud-optima

# Start all services
docker-compose up --build

# Access the application
# Dashboard: http://localhost (Frontend on Nginx)
# API: http://localhost:5000/api
# Backend logs: Watch the terminal output
```

#### **Option 2: Local Development**

**Backend Setup:**
```bash
cd backend
pip install -r requirements.txt
export SIMULATION_MODE=true
export ON_PREMISE_ENABLED=true
python web_app.py
```

**Frontend Setup:**
```bash
cd frontend
npm install
npm run dev
# Access at http://localhost:5173
```

**Database:**
```bash
# Ensure PostgreSQL is running
# Update DB credentials in .env or environment variables
```

---

## 📂 Project Structure

```
cloud-optima/
├── backend/                    # Python Flask API & RL Engine
│   ├── web_app.py             # Flask application entry point
│   ├── logic.py               # Q-Learning algorithm implementation
│   ├── database.py            # PostgreSQL connection & queries
│   ├── monitor.py             # Metrics collection loop
│   ├── cloud_actions.py       # AWS/Azure SDK integration
│   ├── on_premise.py          # Local system monitoring
│   ├── requirements.txt       # Python dependencies
│   ├── Dockerfile             # Backend container config
│   └── q_table.json           # Learned Q-values (RL state)
│
├── frontend/                   # React + Vite Dashboard
│   ├── src/
│   │   ├── App.jsx            # Main application component
│   │   ├── main.jsx           # React entry point
│   │   ├── components/        # Reusable React components
│   │   └── assets/            # Images, fonts, etc.
│   ├── public/                # Static assets
│   ├── package.json           # Node.js dependencies
│   ├── vite.config.js         # Vite bundler config
│   ├── nginx.conf             # Production server config
│   ├── Dockerfile             # Frontend container config
│   └── eslint.config.js       # Code quality rules
│
├── docker-compose.yml         # Multi-container orchestration
├── extract_doc.py            # Documentation extraction utility
├── PROJECT_REPORT.md         # Detailed technical report
├── README.md                 # This file
├── .gitignore               # Git ignore patterns
└── .env.example             # Environment variables template
```

---

## 🔌 API Endpoints

### Metrics & Status
- `GET /api/metrics` - Fetch latest CPU/Network metrics (limit: 20 records)
- `GET /api/decisions` - Fetch latest RL agent decisions (limit: 50 records)
- `GET /api/status` - Check system health & configuration

### Actions
- `POST /api/manual-scale` - Manually trigger scaling action
  ```json
  {"action": "UP|DOWN|HOLD|SCALE_UP|SCALE_DOWN"}
  ```

### Response Format
```json
{
  "status": "success",
  "data": [...],
  "timestamp": "2024-01-15T10:30:45Z"
}
```

---

## 🧠 How It Works

### 1. **Monitoring Phase**
The system collects metrics every 5 seconds:
- CPU utilization
- Network I/O
- Memory usage
- Application response time

### 2. **Decision Phase (RL Agent)**
The Q-Learning agent evaluates the current state and selects an action:
- **SCALE_UP**: Launch new instances
- **SCALE_DOWN**: Terminate underutilized instances
- **HOLD**: Maintain current capacity

Q-Learning formula:
```
Q(s,a) = Q(s,a) + α[r + γ max Q(s',a') - Q(s,a)]
```

### 3. **Execution Phase**
The selected action is executed via cloud SDKs:
- AWS: Boto3 EC2 API
- Azure: Azure Compute SDK
- On-Premise: Direct system commands

### 4. **Logging Phase**
All decisions, metrics, and outcomes are logged to PostgreSQL for audit and learning.

---

## ⚙️ Configuration

### Environment Variables

Create a `.env` file in the root directory:

```bash
# Database Configuration
DB_HOST=db
DB_PORT=5432
DB_NAME=cloud_optima
DB_USER=cloud_optima_user
DB_PASSWORD=your_secure_password

# Cloud Credentials (Optional)
AWS_ACCESS_KEY_ID=your_aws_key
AWS_SECRET_ACCESS_KEY=your_aws_secret
AWS_REGION=us-east-1

AZURE_CLIENT_ID=your_azure_client_id
AZURE_CLIENT_SECRET=your_azure_client_secret
AZURE_SUBSCRIPTION_ID=your_subscription_id
AZURE_TENANT_ID=your_tenant_id

# Feature Flags
SIMULATION_MODE=true              # Enable demo mode without cloud
ON_PREMISE_ENABLED=true           # Monitor local system metrics
RL_LEARNING_RATE=0.1              # Q-Learning alpha parameter
RL_DISCOUNT_FACTOR=0.9            # Q-Learning gamma parameter
RL_EPSILON=0.1                    # Exploration vs exploitation

# API Configuration
FLASK_ENV=production
LOG_LEVEL=INFO
```

---

## 📊 Dashboard Features

The React-based dashboard provides:

- **Real-Time Metrics**: Live CPU, memory, and network graphs
- **RL Decision Log**: View all scaling decisions with reasoning
- **State Visualization**: Current system state and action probabilities
- **Manual Controls**: Override the AI with manual scaling actions
- **Cost Analytics**: Projected savings vs. baseline scaling
- **Health Checks**: Service status and uptime monitoring

---

## 🔧 Development

### Setup Development Environment

```bash
# Install backend dependencies
cd backend
pip install -r requirements.txt

# Install frontend dependencies
cd ../frontend
npm install

# Run linting
npm run lint

# Format code
npm run format
```

### Running Tests

```bash
# Backend (pytest)
cd backend
pytest

# Frontend (Vitest)
cd ../frontend
npm run test
```

### Building for Production

```bash
# Docker build
docker-compose -f docker-compose.yml build

# Push to registry
docker tag cloud-optima-app:latest your-registry/cloud-optima-app:latest
docker push your-registry/cloud-optima-app:latest
```

---

## 📈 Performance Metrics

The system is designed to:
- ✅ Maintain **99.9% uptime** of monitored applications
- ✅ Keep **CPU utilization** between 40-70%
- ✅ **Converge** on optimal policy within 1000 observation cycles
- ✅ **Reduce costs** by 30-50% compared to static scaling
- ✅ Respond to **load changes** within 30 seconds

---

## 🐛 Troubleshooting

### Container won't start
```bash
# Check logs
docker-compose logs -f app

# Restart services
docker-compose down && docker-compose up --build
```

### Database connection issues
```bash
# Verify PostgreSQL is healthy
docker-compose ps

# Reset database
docker-compose exec db psql -U cloud_optima_user -d cloud_optima -c "SELECT version();"
```

### Frontend not communicating with backend
```bash
# Check CORS is enabled in Flask
# Ensure backend is running: http://localhost:5000/api/status
# Check browser console for errors
```

---

## 🗺️ Roadmap

### Phase 2: Advanced AI
- [ ] Deep Q-Networks (DQN) for better decision quality
- [ ] Policy Gradient methods for continuous action spaces
- [ ] Multi-objective optimization (cost vs. performance)

### Phase 3: Enterprise Features
- [ ] Advanced RBAC and multi-tenant support
- [ ] Predictive scaling with forecasting models
- [ ] Cost allocation and chargeback
- [ ] Integration with Kubernetes/ECS

### Phase 4: Production Hardening
- [ ] High availability & disaster recovery
- [ ] Advanced alerting & anomaly detection
- [ ] API rate limiting and authentication
- [ ] Compliance & audit logging (SOC2, ISO27001)

---

## 📚 Documentation

- **[Technical Report](PROJECT_REPORT.md)** - Detailed architecture, design decisions, and implementation details
- **[API Documentation](#-api-endpoints)** - Complete endpoint reference
- **[Deployment Guide](#-quick-start)** - Production deployment instructions

---

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Coding Standards
- Python: Follow PEP 8
- JavaScript/React: Follow ESLint config
- Commit messages: Use conventional commits
- Testing: Maintain 80%+ code coverage

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 👨‍💻 Author & Contact

**Cloud-Optima Development Team**

- 📧 Email: support@cloud-optima.dev
- 🐛 Issues: [GitHub Issues](https://github.com/yourusername/cloud-optima/issues)
- 💬 Discussions: [GitHub Discussions](https://github.com/yourusername/cloud-optima/discussions)

---

## 🙏 Acknowledgments

- Thanks to the open-source community for Flask, React, and the cloud SDKs
- Inspiration from academic research in Reinforcement Learning for distributed systems
- Special thanks to all contributors and testers

---

<div align="center">

**[⬆ Back to top](#cloud-optima-ai-driven-cloud-resource-manager)**

Made with ❤️ for DevOps and SRE teams

</div>

# Cloud-Optima: AIOps Autonomous Resource Management
## Technical Report & Project Documentation

---

## **Table of Contents**
1. [Introduction and Background](#1-introduction-and-background)
2. [Problem Statements](#2-problem-statements)
3. [Solution](#3-solution)
4. [Features and Scope](#4-features-and-scope)
5. [Requirements](#5-requirements)
    - [Elicitation Techniques & Tools](#elicitation-techniques--tools)
    - [Software Requirements Specification (SRS)](#software-requirements-specification-srs)
    - [List of Different Users](#list-of-different-users)
    - [Use Cases](#use-cases)
    - [Functional & Non-Functional Requirements](#functional--non-functional-requirements)
6. [System Design](#6-system-design)
    - [Architecture Design](#architecture-design)
    - [Entity Relationship Diagram (ERD)](#entity-relationship-diagram-erd)
    - [Class Diagram](#class-diagram)
    - [Sequence Diagram](#sequence-diagram)
    - [Activity Diagram](#activity-diagram)
7. [Implementation](#7-implementation)
    - [Development Tools & Technologies](#development-tools--technologies)
    - [Best Practices & Coding Standards](#best-practices--coding-standards)
    - [Libraries & Components](#libraries--components)
8. [Challenges](#8-challenges)
9. [Prototype & Screenshots](#9-prototype--screenshots)
10. [Final Report Summary](#10-final-report-summary)

---

## **1. Introduction and Background**
Cloud-Optima is an autonomous cloud resource management system designed to optimize infrastructure costs and performance using Artificial Intelligence (AIOps). As businesses migrate to multi-cloud environments (AWS, Azure), the complexity of manual scaling and resource allocation has increased exponentially. Cloud-Optima leverages Reinforcement Learning (RL) to automate these decisions, ensuring high availability while minimizing waste.

The project is built on the principle of a **Closed-Loop Control System**, where the system continuously monitors performance metrics, learns from the environment, and executes scaling actions without human intervention.

---

## **2. Problem Statements**
- **Over-Provisioning**: Companies often pay for resources they don't use to avoid downtime during traffic spikes.
- **Under-Provisioning**: Slow manual responses to traffic surges lead to high latency and poor user experience.
- **Complexity of Multi-Cloud**: Managing different APIs and scaling policies across AWS and Azure is error-prone.
- **Decision Fatigue**: IT teams are overwhelmed by the volume of monitoring data, leading to delayed or suboptimal scaling decisions.

---

## **3. Solution**
Cloud-Optima provides a **3-Tier AIOps Framework** that decouples the logic of monitoring, decision-making, and execution:
1. **Monitoring Layer**: Collects real-time telemetry (CPU, Network, Latency).
2. **Intelligence Layer**: Uses a Reinforcement Learning agent (Q-Learning) to determine whether to Scale Up, Scale Down, or Hold.
3. **Execution Layer**: Communicates with Cloud Service Providers (CSPs) to apply changes.

The system includes a **Modern React Dashboard** for real-time visibility and a **Built-in Simulation Engine** for testing without incurring cloud costs.

---

## **4. Features and Scope**
- **Real-Time Dashboard**: Visual representation of system health and RL agent decisions.
- **Autonomous Scaling**: AI-driven horizontal and vertical scaling.
- **Multi-Cloud Support**: Integrated adapters for Azure and AWS.
- **On-Premise Monitoring**: Direct integration with local hardware (CPU, RAM, Network) using `psutil`.
- **Hybrid Engine**: Seamless switching between "Real Cloud", "On-Premise", and "Simulated" modes.
- **Historical Audit**: Full logging of every AI decision and its impact on the system.
- **Manual Override**: Admin capability to intervene in autonomous operations if necessary.

---

## **5. Requirements**

### **Elicitation Techniques & Tools**
- **Interviews**: Conducted with DevOps engineers to identify pain points in manual scaling.
- **Market Survey**: Analyzed existing tools like AWS Auto Scaling and Datadog to identify gaps in autonomous AI integration.
- **Literature Survey**: Reviewed academic papers on Reinforcement Learning in distributed systems.
- **Prototyping**: Developed a low-fidelity wireframe in Figma, followed by a functional React prototype.

### **Software Requirements Specification (SRS)**
The system must maintain 99.9% uptime of the monitored application while keeping average CPU utilization between 40% and 70%. The RL agent must converge on an optimal policy within 1000 observation cycles.

### **List of Different Users**
1. **Admin**: Full access to system configuration, cloud keys, and manual scaling controls.
2. **Owner/Stakeholder**: Access to cost-saving reports and performance high-level dashboards.
3. **Customer (End User)**: The application users who benefit from low latency and high availability (indirect users).

### **Use Cases**
- **UC-01: Configure Cloud Provider**: Admin inputs Azure/AWS credentials.
- **UC-02: Monitor System Health**: Dashboard displays real-time CPU and Network metrics.
- **UC-03: Train RL Agent**: System learns optimal scaling thresholds through trial and error.
- **UC-04: Execute Scaling**: The Execution Layer triggers a VM instance launch in Azure.

### **Functional & Non-Functional Requirements**
- **Functional**:
  - System must fetch metrics every 5 seconds.
  - System must support "Demo Mode" with simulated data.
  - System must provide a REST API for frontend communication.
- **Non-Functional**:
  - **Responsiveness**: Dashboard must be responsive for mobile and 32-inch XXL screens.
  - **Reliability**: Database fallback to in-memory storage if PostgreSQL is unavailable.
  - **Scalability**: The backend must handle monitoring for up to 100 concurrent instances.

---

## **6. System Design**

### **Architecture Design**
Cloud- **Decoupled 3-Tier Architecture**:
- **Frontend**: React 19 + Vite + Tailwind CSS (Single Page Application).
- **Backend**: Flask REST API (Python).
- **Intelligence**: Python-based RL Agent + Monitor Service.
- **Adapters**: `CloudAdapter` (AWS/Azure) and `OnPremiseAdapter` (Local Hardware).
- **Storage**: PostgreSQL (Time-series metrics) + In-memory Fallback.

### **Entity Relationship Diagram (ERD)**
- **Metrics Table**: `id`, `cpu_util`, `network_in`, `response_time`, `mode`, `created_at`.
- **Decisions Table**: `id`, `action` (ScaleUp/Down/Hold), `reason`, `created_at`.

### **Class Diagram**
- `Monitor`: Handles data collection from CSPs.
- `RLAgent`: Contains `get_state`, `decide_action`, and `update_q_table`.
- `CloudAdapter`: Interface for `AzureAdapter` and `AWSAdapter`.
- `Database`: Manages connections and CRUD operations.

### **Sequence Diagram**
1. `Monitor` requests metrics from `CloudAdapter`.
2. `CloudAdapter` returns JSON metrics.
3. `Monitor` sends metrics to `RLAgent`.
4. `RLAgent` returns a `Decision`.
5. `Monitor` instructs `CloudAdapter` to execute `Decision`.
6. `Monitor` logs results to `Database`.

### **Activity Diagram**
- **Start** -> **Fetch Metrics** -> **Is Load High?** -> **Yes: Scale Up** -> **No: Is Load Low?** -> **Yes: Scale Down** -> **No: Hold** -> **Update Dashboard** -> **Loop**.

---

## **7. Implementation**

### **Development Tools & Technologies**
- **Languages**: Python 3.12, JavaScript (ES6+).
- **Frontend**: React, Recharts (Visualization), Lucide-React (Icons).
- **Backend**: Flask, Flask-CORS.
- **Cloud SDKs**: `boto3` (AWS), `azure-mgmt-compute`.
- **Infrastructure**: Docker & Docker-Compose (Multi-container orchestration).
- **Architecture Restructuring**: Decoupled `backend/` and `frontend/` microservices.

### **Best Practices & Coding Standards**
- **Modular Design**: Separating logic into `logic.py`, `database.py`, and `monitor.py`.
- **Error Handling**: Graceful fallback to simulated data when cloud credentials or DBs are missing.
- **Responsive Design**: Mobile-first approach using Tailwind's utility classes.
- **Environment Safety**: Sensitive keys stored in `.env` files.

### **Libraries & Components**
- `psycopg2-binary`: PostgreSQL adapter.
- `axios`: For frontend-backend API calls.
- `python-dotenv`: Environment variable management.

---

## **8. Challenges**
- **Cold Start Problem**: RL agents require time to learn; solved by pre-training with historical data.
- **Cloud Latency**: API calls to Azure can be slow; solved by asynchronous monitoring cycles.
- **Screen Scaling**: Handling XXL displays (32-inch LCD) required custom max-width containers and adaptive chart heights.
- **Dependency Hell**: Resolved by using specific versions in `requirements.txt` and Docker.

---

## **9. Prototype & Screenshots**
The prototype is a fully functional web dashboard. 
- **Header**: Shows system status and active engine (Cloud vs. Simulated).
- **Charts**: Real-time line graphs for CPU, Network, and Latency.
- **Logs**: A live feed of AI decisions with timestamps and reasoning.
- **Responsive Layout**: Adapts from 400px (Mobile) to 2560px (XXL).

---

## **10. Final Report Summary**
Cloud-Optima successfully demonstrates that Reinforcement Learning can be applied to cloud infrastructure to reduce costs and improve performance. The system's ability to switch between real and simulated modes makes it a versatile tool for both production environments and educational demonstrations. The project fulfills all requirements set out in the initial design documentation (Chapters 1-5).

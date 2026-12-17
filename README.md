# Zyrion-F_GenAI_and_Agentic_AI
It is the AI software for our project called Zyrion - F which comprises 3 agentic AI 

ZYRION - F
Low-Cost Smart Groundwater Fluoride Purification & AI Monitoring System
Built by Team Hacking Titans for HackNorth: Polar Edition (Open Innovation) | AI Club VIT Chennai x IEEE SSCS | Dec 17–18, 2026

Overview
ZYRION - F is an affordable, compact groundwater purification and smart monitoring system designed for rural households, communities, schools, and institutions. It combines activated alumina ($\text{Al}_2\text{O}_3$) beads and water hyacinth root bioabsorbent beads to reduce excess fluoride in borewell water, paired with an ESP32-based digital monitoring unit and bilingual (English & Tamil) Generative/Agentic AI for real-time water quality tracking, safety alerts, and maintenance planning.

The Problem
Who is affected: Rural households, schools, and communities dependent on borewell groundwater for drinking, cooking, and daily use.
Health impact: Long-term consumption of groundwater with excess fluoride leads to skeletal fluorosis and severe health damage, especially among children and vulnerable populations.

Limitations of existing methods: Conventional approaches such as the Nalgonda technique, Reverse Osmosis (RO), and electrocoagulation often involve complex chemical handling, high reject-water waste, heavy electricity dependence, and difficult maintenance in rural areas.

Our Solution
ZYRION - F integrates treatment, measurement, and AI-driven guidance into one accessible system:
Dual-Media Fluoride Removal: Uses a compact bed of water hyacinth bioabsorbent beads and an activated alumina ($\text{Al}_2\text{O}_3$) adsorption column to remove excess fluoride.

Before & After Water Testing: Measures inlet and outlet fluoride concentrations and calculates removal efficiency (%) digitally.

Smart AI Monitoring (Rudran Dashboard): Displays real-time readings, filter capacity, and bilingual (English & Tamil) alerts and reports powered by specialized AI agents.

Multi-Agent AI System
Vritra (Safety Guard): Rule-based safety monitor that tracks test status and controls valve state (e.g., Valve Open/Closed based on safe limits).
Mayastra (Maintenance Planner): Tracks remaining filter capacity (in litres and days) and forecasts cartridge replacement dates.
Bali (Generative AI Helper): Interactive assistant that answers questions about water safety, cartridge life, and generates weekly passbooks in English or Tamil.

System Architectur
Hardware Pipeline
Fluoride Sensor ──► ESP32 Controller ──► Wi-Fi Communication ──► Cloud / Firebase ──► Notifications & LCD Display


Software & AI Pipeline

Sensor Data Input (Initial & Final Readings)
       │
       ▼
Data Processing (Clean & Validate Readings)
       │
       ▼
Model / Logic (Removal Efficiency Analysis + English & Tamil Support)
       │
       ▼
Output (Water Quality Status, Filter Result & GenAI Alerts/Reports)


Fail-Safe Handling: If an invalid sensor reading occurs or Wi-Fi disconnects, the ESP32 displays the error state locally on the LCD so users are never left without feedback.

Tech Stack

Layer

Technologies Used

Hardware & IoT

ESP32 Microcontroller, Fluoride Measurement System, LCD Display

Filtration Media

Activated Alumina Beads ($\text{Al}_2\text{O}_3$), Water Hyacinth Root Bioabsorbent

Embedded Firmware

Embedded C/C++ (Arduino IDE)

Backend & Data

Python, Firebase (Cloud Storage & Real-Time Monitoring)

AI & Agents

Generative AI & Agentic AI (built with Google AI Studio & ChatGPT)

Key Results & Prototype Metrics

Up to 90% fluoride removal efficiency

45 seconds treatment time

38 groundwater samples tested

Demo Benchmark:

Sample Test: Inlet $3.0\text{ mg/L}$ $\rightarrow$ Outlet $1.0\text{ mg/L}$

Dashboard Simulation: Inlet $2.40\text{ mg/L}$ $\rightarrow$ Outlet $0.60\text{ mg/L}$ ($75.0\%$ reduction, $1000\text{ L}$ filter capacity)

Safety, Ethics & Honest Limitations

Data Privacy: Stores only water-quality readings and filtration metrics; no personal or sensitive user data is required.

Water Safety: Requires calibrated testing to verify treatment performance. Treated water is not declared safe for drinking without appropriate laboratory and regulatory water-quality validation.

Hardware Safety: Built with low-voltage ESP32 electronics, insulated wiring, and a water-protected enclosure to prevent leakage or electrical contact.

Environmental Ethics: Plans for safe handling, disposal, or regeneration of exhausted activated alumina media.

Known Limits: Adsorption efficiency varies with water pH, contact time, and competing ions; activated alumina has a finite adsorption capacity and requires periodic replacement or regeneration.

Roadmap

Next 2 Weeks: Finalize the working filtration prototype, run repeated before-and-after fluoride tests, optimize alumina quantity/flow rate/contact time, and document experimental accuracy.

Next 3 Months: Build a compact, affordable enclosure, finalize ESP32 real-time display integration, research adsorbent regeneration, conduct multi-location groundwater pilot tests, and complete cost analysis.

At Scale: Partner with NGOs and rural water-supply organizations, pursue water-quality certifications and regulatory compliance, and deploy community-level units across fluoride-affected regions in India and globally.

Team — Hacking Titans

Name

Role

V. Ratan Lal

Team Leader

S. Bavankumar

Hardware Developer

D. Selvaboopathi

Full Stack Developer

R. Sivadharani

Documentation & Research Lead

Repository: github.com/ratanlal2008/generative-ai-agents-

Team Contact: +91 9509417631

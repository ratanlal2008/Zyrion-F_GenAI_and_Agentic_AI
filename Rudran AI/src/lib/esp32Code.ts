export const ESP32_FIRMWARE_CODE = `// Rudran ESP32 Flow & Valve Controller (115200 baud)
// Sends {"litres": total} every 1000 ms
// Receives: 'S' = SAFE (valve open), 'W' = WARNING (valve open + beep),
//           'X' = STOP (valve closed + alarm), 'M' = Mute buzzer

#define FLOW_PIN 27
#define VALVE_PIN 26
#define BUZZER_PIN 25

volatile unsigned long pulseCount = 0;
const float PULSES_PER_LITRE = 450.0; // YF-S201 calibration
double totalLitres = 0.0;

char currentMode = 'S';
bool muted = false;
unsigned long lastReportMs = 0;

void IRAM_ATTR onFlowPulse() {
  pulseCount++;
}

void setup() {
  Serial.begin(115200);
  pinMode(FLOW_PIN, INPUT_PULLUP);
  pinMode(VALVE_PIN, OUTPUT);
  pinMode(BUZZER_PIN, OUTPUT);

  digitalWrite(VALVE_PIN, HIGH); // Default open until command
  digitalWrite(BUZZER_PIN, LOW);

  attachInterrupt(digitalPinToInterrupt(FLOW_PIN), onFlowPulse, FALLING);
}

void applyCommand(char cmd) {
  if (cmd == 'M') {
    muted = true;
    digitalWrite(BUZZER_PIN, LOW);
    return;
  }
  if (cmd == 'S' || cmd == 'W' || cmd == 'X') {
    currentMode = cmd;
    if (cmd == 'S') {
      muted = false;
      digitalWrite(VALVE_PIN, HIGH);
      digitalWrite(BUZZER_PIN, LOW);
    } else if (cmd == 'W') {
      digitalWrite(VALVE_PIN, HIGH);
      if (!muted) {
        tone(BUZZER_PIN, 1200, 120);
      }
    } else if (cmd == 'X') {
      digitalWrite(VALVE_PIN, LOW); // Close solenoid valve
      if (!muted) {
        tone(BUZZER_PIN, 800, 350);
      }
    }
  }
}

void loop() {
  while (Serial.available() > 0) {
    char c = (char)Serial.read();
    applyCommand(c);
  }

  unsigned long now = millis();
  if (now - lastReportMs >= 1000) {
    lastReportMs = now;
    noInterrupts();
    unsigned long pulses = pulseCount;
    pulseCount = 0;
    interrupts();

    totalLitres += (double)pulses / PULSES_PER_LITRE;

    Serial.print("{\\"litres\\":");
    Serial.print(totalLitres, 3);
    Serial.println("}");
  }
}`;

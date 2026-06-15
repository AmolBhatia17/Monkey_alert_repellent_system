#include <Servo.h>

Servo servo1;  // Pin 5
Servo servo2;  // Pin 6

int center1 = 90;  // center position for servo1
int center2 = 90;  // center position for servo2

void setup() {
  servo1.attach(5);
  servo2.attach(6);
}

void loop() {
  // Move servo1 (+45° and -45°)
  servo1.write(center1 + 45);  // 135°
  delay(1000);
  servo1.write(center1 - 45);  // 45°
  delay(1000);

  // Move servo2 (+15° and -15°)
  servo2.write(center2 + 15);  // 105°
  delay(1000);
  servo2.write(center2 - 15);  // 75°
  delay(1000);
}
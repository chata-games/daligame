# Camino a la Gloria

DaliGame is a five-a-side arcade football game. The player controls Spain’s number 19, Lamine Yamal. Teammates and opponents use computer control. The cover uses an original fictional player illustration.

- **Road to glory:** three knockout matches against Netherlands, France, then Argentina. Completed rounds are saved on this device. Defeat permits a retry of the current round.
- **Quick match:** one match against Netherlands.
- **Training:** teammates and a rival goalkeeper, with no clock or defeat.
- **Match:** 90 seconds of active play, split into two halves. Celebrations and pauses do not consume match time.
- **Sudden death:** after a tied match, the next goal wins.
- **Pass / Call / Tackle:** one contextual action. Pass with the ball, request a return pass when a teammate holds it, or tackle a nearby opponent.
- **Charge:** hold Shoot to increase shot speed and height, then release. Movement directs the shot within the goal mouth.
- **Stamina:** sprint consumes it; ordinary movement restores it.
- **Boards:** pitch edges return the ball. There are no fouls, offsides, or throw-ins.

The pitch uses fixed world coordinates. Spain always attacks positive X. In portrait view, rendering and input rotate together so Spain attacks upward. All characters remain upright. The simulation uses fixed time steps and has no DOM or wall-clock timers. Native HTML controls sit over the canvas. Pause is automatic when the page loses focus or becomes hidden.

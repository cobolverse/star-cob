       IDENTIFICATION DIVISION.
       PROGRAM-ID. HULLS.
      *----------------------------------------------------------------
      * A vertex program: CALLed for every corner of every triangle of
      * every ship in the sky. THINGS says where each ship is, TURNS
      * how it is turned and TINTS what colour it is. MODEL holds the
      * shapes, one row for each kind of ship. It hands FACE a flat
      * colour for the triangle, lit by the sun, and how much fog.
      *----------------------------------------------------------------
       DATA DIVISION.
       WORKING-STORAGE SECTION.
      * Change these while it plays.
       01 SUN-X                COMP-1 VALUE -0.45.
          88 SUN-X-RANGE       VALUE -1 THRU 1.
       01 SUN-Y                COMP-1 VALUE 0.80.
          88 SUN-Y-RANGE       VALUE -1 THRU 1.
       01 SUN-Z                COMP-1 VALUE -0.40.
          88 SUN-Z-RANGE       VALUE -1 THRU 1.
       01 AMBIENT              COMP-1 VALUE 0.42.
          88 AMBIENT-RANGE     VALUE 0 THRU 1.
       01 FOG-START            COMP-1 VALUE 160.
          88 FOG-START-RANGE   VALUE 0 THRU 600.
       01 FOG-END              COMP-1 VALUE 430.
          88 FOG-END-RANGE     VALUE 50 THRU 1200.
       LOCAL-STORAGE SECTION.
       01 KIND                 PIC S9(4) COMP-5.
       01 CORNER               PIC S9(4) COMP-5.
       01 FIRST-CORNER         PIC S9(4) COMP-5.
       01 C                    PIC S9(4) COMP-5.
       01 HUE                  PIC S9(4) COMP-5.
       01 CY                   COMP-1.
       01 SY                   COMP-1.
       01 CP                   COMP-1.
       01 SP                   COMP-1.
       01 CR                   COMP-1.
       01 SR                   COMP-1.
       01 X                    COMP-1.
       01 Y                    COMP-1.
       01 Z                    COMP-1.
       01 T                    COMP-1.
       01 CORNERS.
          05 W-CORNER OCCURS 3.
             10 WX             COMP-1.
             10 WY             COMP-1.
             10 WZ             COMP-1.
       01 NX                   COMP-1.
       01 NY                   COMP-1.
       01 NZ                   COMP-1.
       01 N-LEN                COMP-1.
       01 LIT                  COMP-1.
       01 DEPTH                COMP-1.
       01 VX                   COMP-1.
       01 VY                   COMP-1.
       01 VZ                   COMP-1.
       LINKAGE SECTION.
       COPY CAMERA.
       01 VERTEX.
          05 VERTEX-NO         PIC S9(9) COMP-5.
          05 THING-NO          PIC S9(9) COMP-5.
       01 PLACE.
          05 PLACE-X           COMP-1.
          05 PLACE-Y           COMP-1.
          05 PLACE-Z           COMP-1.
          05 PLACE-W           COMP-1.
       01 FACE.
          05 FACE-R            COMP-1.
          05 FACE-G            COMP-1.
          05 FACE-B            COMP-1.
          05 FACE-FOG          COMP-1.
       01 MODEL.
          05 MODEL-ROW         OCCURS 32.
             10 MODEL-CORNER   OCCURS 288.
                15 M-X         COMP-1.
                15 M-Y         COMP-1.
                15 M-Z         COMP-1.
                15 M-HUE       COMP-1.
       01 THINGS.
          05 THING             OCCURS 192.
             10 T-X            COMP-1.
             10 T-Y            COMP-1.
             10 T-Z            COMP-1.
             10 T-KIND         COMP-1.
       01 TURNS.
          05 TURN              OCCURS 192.
             10 T-YAW          COMP-1.
             10 T-PITCH        COMP-1.
             10 T-ROLL         COMP-1.
             10 T-SIZE         COMP-1.
       01 TINTS.
          05 TINT              OCCURS 192.
             10 T-R            COMP-1.
             10 T-G            COMP-1.
             10 T-B            COMP-1.
             10 T-FLASH        COMP-1.
       PROCEDURE DIVISION USING CAMERA VERTEX PLACE FACE.
       MAIN-LINE.
           COMPUTE KIND = T-KIND(THING-NO + 1)
           COMPUTE FIRST-CORNER = VERTEX-NO
                                - FUNCTION MOD(VERTEX-NO, 3)
           MOVE 9 TO PLACE-X
           MOVE 9 TO PLACE-Y
           MOVE 0 TO PLACE-Z
           MOVE 1 TO PLACE-W
           MOVE 0 TO FACE-R
           MOVE 0 TO FACE-G
           MOVE 0 TO FACE-B
           MOVE 0 TO FACE-FOG
           IF KIND < 1 OR KIND > 31
               GOBACK
           END-IF
           COMPUTE HUE = M-HUE(KIND + 1, VERTEX-NO + 1)
      *    A hue of zero is a corner this shape doesn't use.
           IF HUE < 1
               GOBACK
           END-IF
           PERFORM TURN-THE-SHIP
           PERFORM VARYING C FROM 1 BY 1 UNTIL C > 3
               COMPUTE CORNER = FIRST-CORNER + C - 1
               PERFORM PLACE-A-CORNER
           END-PERFORM
           PERFORM FACE-THE-SUN
      *    Facing away from the camera: draw nothing.
           IF NX * (WX(1) - CAM-X) + NY * (WY(1) - CAM-Y)
                 + NZ * (WZ(1) - CAM-Z) > 0
               GOBACK
           END-IF
           PERFORM PAINT
           COMPUTE C = FUNCTION MOD(VERTEX-NO, 3) + 1
           PERFORM LOOK
           GOBACK.

       TURN-THE-SHIP.
           COMPUTE CY = FUNCTION COS(T-YAW(THING-NO + 1))
           COMPUTE SY = FUNCTION SIN(T-YAW(THING-NO + 1))
           COMPUTE CP = FUNCTION COS(T-PITCH(THING-NO + 1))
           COMPUTE SP = FUNCTION SIN(T-PITCH(THING-NO + 1))
           COMPUTE CR = FUNCTION COS(T-ROLL(THING-NO + 1))
           COMPUTE SR = FUNCTION SIN(T-ROLL(THING-NO + 1)).

       PLACE-A-CORNER.
      *    Roll about the nose, pitch about the wings, then yaw.
           COMPUTE X = M-X(KIND + 1, CORNER + 1) * T-SIZE(THING-NO + 1)
           COMPUTE Y = M-Y(KIND + 1, CORNER + 1) * T-SIZE(THING-NO + 1)
           COMPUTE Z = M-Z(KIND + 1, CORNER + 1) * T-SIZE(THING-NO + 1)
           COMPUTE T = X * CR - Y * SR
           COMPUTE Y = X * SR + Y * CR
           MOVE T TO X
           COMPUTE T = Y * CP - Z * SP
           COMPUTE Z = Y * SP + Z * CP
           MOVE T TO Y
           COMPUTE T = X * CY + Z * SY
           COMPUTE Z = Z * CY - X * SY
           MOVE T TO X
           COMPUTE WX(C) = X + T-X(THING-NO + 1)
           COMPUTE WY(C) = Y + T-Y(THING-NO + 1)
           COMPUTE WZ(C) = Z + T-Z(THING-NO + 1).

       FACE-THE-SUN.
           COMPUTE NX = (WY(2) - WY(1)) * (WZ(3) - WZ(1))
                      - (WZ(2) - WZ(1)) * (WY(3) - WY(1))
           COMPUTE NY = (WZ(2) - WZ(1)) * (WX(3) - WX(1))
                      - (WX(2) - WX(1)) * (WZ(3) - WZ(1))
           COMPUTE NZ = (WX(2) - WX(1)) * (WY(3) - WY(1))
                      - (WY(2) - WY(1)) * (WX(3) - WX(1))
           COMPUTE N-LEN = FUNCTION SQRT(NX * NX + NY * NY + NZ * NZ)
                         + 0.000001
           COMPUTE NX = NX / N-LEN
           COMPUTE NY = NY / N-LEN
           COMPUTE NZ = NZ / N-LEN
           COMPUTE LIT = FUNCTION MAX(0, NX * SUN-X + NY * SUN-Y
                       + NZ * SUN-Z) / FUNCTION SQRT(SUN-X * SUN-X
                       + SUN-Y * SUN-Y + SUN-Z * SUN-Z + 0.0001).

       PAINT.
      *    1 is the ship's own colour, 2 its dark trim, 3 glass,
      *    4 a light in its own colour, 5 bare metal, 6 white-hot,
      *    7 warning red and 8 orange paint. 4, 6 and 7 shine by
      *    themselves, so the sun doesn't shade them.
           EVALUATE HUE
               WHEN 1
                   MOVE T-R(THING-NO + 1) TO FACE-R
                   MOVE T-G(THING-NO + 1) TO FACE-G
                   MOVE T-B(THING-NO + 1) TO FACE-B
               WHEN 2
                   COMPUTE FACE-R = 0.10 + 0.25 * T-R(THING-NO + 1)
                   COMPUTE FACE-G = 0.10 + 0.25 * T-G(THING-NO + 1)
                   COMPUTE FACE-B = 0.12 + 0.25 * T-B(THING-NO + 1)
               WHEN 3
                   MOVE 0.20 TO FACE-R
                   MOVE 0.55 TO FACE-G
                   MOVE 0.95 TO FACE-B
               WHEN 4
                   COMPUTE FACE-R = 0.5 + 0.5 * T-R(THING-NO + 1)
                   COMPUTE FACE-G = 0.5 + 0.5 * T-G(THING-NO + 1)
                   COMPUTE FACE-B = 0.5 + 0.5 * T-B(THING-NO + 1)
               WHEN 5
                   MOVE 0.78 TO FACE-R
                   MOVE 0.76 TO FACE-G
                   MOVE 0.70 TO FACE-B
               WHEN 6
                   MOVE 1.00 TO FACE-R
                   MOVE 0.96 TO FACE-G
                   MOVE 0.82 TO FACE-B
               WHEN 7
                   MOVE 1.00 TO FACE-R
                   MOVE 0.28 TO FACE-G
                   MOVE 0.16 TO FACE-B
               WHEN OTHER
                   MOVE 1.00 TO FACE-R
                   MOVE 0.50 TO FACE-G
                   MOVE 0.12 TO FACE-B
           END-EVALUATE
           IF HUE NOT = 4 AND HUE NOT = 6 AND HUE NOT = 7
               COMPUTE FACE-R = FACE-R * (AMBIENT + (1 - AMBIENT) * LIT)
               COMPUTE FACE-G = FACE-G * (AMBIENT + (1 - AMBIENT) * LIT)
               COMPUTE FACE-B = FACE-B * (AMBIENT + (1 - AMBIENT) * LIT)
           END-IF
      *    Hit just now: white for a moment.
           MOVE T-FLASH(THING-NO + 1) TO T
           COMPUTE FACE-R = FACE-R + (1 - FACE-R) * T
           COMPUTE FACE-G = FACE-G + (1 - FACE-G) * T
           COMPUTE FACE-B = FACE-B + (1 - FACE-B) * T.

       LOOK.
      *    Into the camera's own frame: yaw, pitch, then roll.
           COMPUTE VX = WX(C) - CAM-X
           COMPUTE VY = WY(C) - CAM-Y
           COMPUTE VZ = WZ(C) - CAM-Z
           COMPUTE T = VX * FUNCTION COS(CAM-YAW)
                     - VZ * FUNCTION SIN(CAM-YAW)
           COMPUTE VZ = VZ * FUNCTION COS(CAM-YAW)
                      + VX * FUNCTION SIN(CAM-YAW)
           MOVE T TO VX
           COMPUTE T = VY * FUNCTION COS(CAM-PITCH)
                     - VZ * FUNCTION SIN(CAM-PITCH)
           COMPUTE VZ = VZ * FUNCTION COS(CAM-PITCH)
                      + VY * FUNCTION SIN(CAM-PITCH)
           MOVE T TO VY
           COMPUTE T = VX * FUNCTION COS(CAM-ROLL)
                     + VY * FUNCTION SIN(CAM-ROLL)
           COMPUTE VY = VY * FUNCTION COS(CAM-ROLL)
                      - VX * FUNCTION SIN(CAM-ROLL)
           MOVE T TO VX
           COMPUTE DEPTH = VZ
           COMPUTE PLACE-X = VX * CAM-LENS * SCREEN-H / SCREEN-W
           COMPUTE PLACE-Y = VY * CAM-LENS
           COMPUTE PLACE-Z = DEPTH * 1.002 - 1.002
           MOVE DEPTH TO PLACE-W
           COMPUTE FACE-FOG = FUNCTION MIN(1, FUNCTION MAX(0,
                   (DEPTH - FOG-START) / (FOG-END - FOG-START))).

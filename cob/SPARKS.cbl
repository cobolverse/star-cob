       IDENTIFICATION DIVISION.
       PROGRAM-ID. SPARKS.
      *----------------------------------------------------------------
      * A vertex program: CALLed once for every spark. When something
      * blows up the page throws a few dozen of them; this says where
      * each one is on the screen and how big. SPARK draws it.
      *----------------------------------------------------------------
       DATA DIVISION.
       WORKING-STORAGE SECTION.
      * Change these while it plays.
       01 SPARK-SIZE           COMP-1 VALUE 1.0.
          88 SPARK-SIZE-RANGE  VALUE 0.1 THRU 6.
       LOCAL-STORAGE SECTION.
       01 N                    PIC S9(9) COMP-5.
       01 VX                   COMP-1.
       01 VY                   COMP-1.
       01 VZ                   COMP-1.
       01 T                    COMP-1.
       LINKAGE SECTION.
       COPY CAMERA.
       01 VERTEX.
          05 VERTEX-NO         PIC S9(9) COMP-5.
       01 PLACE.
          05 PLACE-X           COMP-1.
          05 PLACE-Y           COMP-1.
          05 PLACE-Z           COMP-1.
          05 PLACE-W           COMP-1.
       01 GLOW.
          05 GLOW-R            COMP-1.
          05 GLOW-G            COMP-1.
          05 GLOW-B            COMP-1.
          05 GLOW-LIFE         COMP-1.
       01 POINT-SIZE           COMP-1.
       01 SPARK-AT.
          05 SPARK-PLACE       OCCURS 384.
             10 S-X            COMP-1.
             10 S-Y            COMP-1.
             10 S-Z            COMP-1.
             10 S-LIFE         COMP-1.
       01 SPARK-LOOK.
          05 SPARK-PAINT       OCCURS 384.
             10 S-R            COMP-1.
             10 S-G            COMP-1.
             10 S-B            COMP-1.
             10 S-SIZE         COMP-1.
       PROCEDURE DIVISION USING CAMERA VERTEX PLACE GLOW POINT-SIZE.
       MAIN-LINE.
           COMPUTE N = VERTEX-NO + 1
           MOVE 9 TO PLACE-X
           MOVE 9 TO PLACE-Y
           MOVE 0 TO PLACE-Z
           MOVE 1 TO PLACE-W
           MOVE 0 TO POINT-SIZE
           IF S-LIFE(N) <= 0
               GOBACK
           END-IF
           COMPUTE VX = S-X(N) - CAM-X
           COMPUTE VY = S-Y(N) - CAM-Y
           COMPUTE VZ = S-Z(N) - CAM-Z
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
           IF VZ < 1
               GOBACK
           END-IF
           COMPUTE PLACE-X = VX * CAM-LENS * SCREEN-H / SCREEN-W
           COMPUTE PLACE-Y = VY * CAM-LENS
           COMPUTE PLACE-Z = VZ * 1.002 - 1.002
           MOVE VZ TO PLACE-W
           COMPUTE POINT-SIZE = FUNCTION MIN(64, FUNCTION MAX(1,
                   S-SIZE(N) * SPARK-SIZE * CAM-LENS * SCREEN-H
                   / (2 * VZ)))
           MOVE S-R(N) TO GLOW-R
           MOVE S-G(N) TO GLOW-G
           MOVE S-B(N) TO GLOW-B
           COMPUTE GLOW-LIFE = FUNCTION MIN(1, S-LIFE(N))
           GOBACK.

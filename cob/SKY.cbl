       IDENTIFICATION DIVISION.
       PROGRAM-ID. SKY.
      *----------------------------------------------------------------
      * Everything behind the ships: CALLed once for every pixel. It
      * sends a ray from the camera through the pixel. A ray that goes
      * down meets the ground, which is one long punched card; a ray
      * that goes up sees the sky, the hills and the stars.
      *----------------------------------------------------------------
       DATA DIVISION.
       WORKING-STORAGE SECTION.
      * Change these while it plays.
       01 TILE                 COMP-1 VALUE 24.
          88 TILE-RANGE        VALUE 4 THRU 96.
       01 HOLES                COMP-1 VALUE 0.55.
          88 HOLES-RANGE       VALUE 0 THRU 1.
       01 GRID-GLOW            COMP-1 VALUE 0.85.
          88 GRID-GLOW-RANGE   VALUE 0 THRU 2.
       01 HILLS                COMP-1 VALUE 0.09.
          88 HILLS-RANGE       VALUE 0 THRU 0.4.
       01 SUN-SIZE             COMP-1 VALUE 0.16.
          88 SUN-SIZE-RANGE    VALUE 0 THRU 0.6.
       01 STARS                COMP-1 VALUE 0.985.
          88 STARS-RANGE       VALUE 0.9 THRU 1.
       LOCAL-STORAGE SECTION.
       01 U                    COMP-1.
       01 V                    COMP-1.
       01 DX                   COMP-1.
       01 DY                   COMP-1.
       01 DZ                   COMP-1.
       01 T                    COMP-1.
       01 GX                   COMP-1.
       01 GZ                   COMP-1.
       01 CX                   COMP-1.
       01 CZ                   COMP-1.
       01 FX                   COMP-1.
       01 FZ                   COMP-1.
       01 EDGE                 COMP-1.
       01 HOLE                 COMP-1.
       01 DICE                 COMP-1.
       01 FAR                  COMP-1.
       01 R                    COMP-1.
       01 G                    COMP-1.
       01 B                    COMP-1.
       01 H                    COMP-1.
       01 RIDGE                COMP-1.
       01 GLOW                 COMP-1.
       LINKAGE SECTION.
       COPY CAMERA.
       01 SKY-COLOURS.
          05 TOP-R             COMP-1.
          05 TOP-G             COMP-1.
          05 TOP-B             COMP-1.
          05 GROUND-R          COMP-1.
          05 GROUND-G          COMP-1.
          05 GROUND-B          COMP-1.
          05 GRID-R            COMP-1.
          05 GRID-G            COMP-1.
          05 GRID-B            COMP-1.
          05 SUN-R             COMP-1.
          05 SUN-G             COMP-1.
          05 SUN-B             COMP-1.
       01 PIXEL.
          05 PIXEL-X           COMP-1.
          05 PIXEL-Y           COMP-1.
       01 COLOR-OUT.
          05 OUT-R             COMP-1.
          05 OUT-G             COMP-1.
          05 OUT-B             COMP-1.
       PROCEDURE DIVISION USING CAMERA SKY-COLOURS PIXEL COLOR-OUT.
       MAIN-LINE.
           COMPUTE U = (2 * PIXEL-X / SCREEN-W - 1) * SCREEN-W
                     / SCREEN-H / CAM-LENS
           COMPUTE V = (2 * PIXEL-Y / SCREEN-H - 1) / CAM-LENS
           PERFORM AIM-THE-RAY
           IF DY < -0.0005
               PERFORM HIT-THE-GROUND
           ELSE
               PERFORM LOOK-UP
           END-IF
           MOVE R TO OUT-R
           MOVE G TO OUT-G
           MOVE B TO OUT-B
           GOBACK.

       AIM-THE-RAY.
      *    The camera turned the world one way; turn the ray back.
           COMPUTE DX = U * FUNCTION COS(CAM-ROLL)
                      - V * FUNCTION SIN(CAM-ROLL)
           COMPUTE DY = V * FUNCTION COS(CAM-ROLL)
                      + U * FUNCTION SIN(CAM-ROLL)
           MOVE 1 TO DZ
           COMPUTE T = DY * FUNCTION COS(CAM-PITCH)
                     + DZ * FUNCTION SIN(CAM-PITCH)
           COMPUTE DZ = DZ * FUNCTION COS(CAM-PITCH)
                      - DY * FUNCTION SIN(CAM-PITCH)
           MOVE T TO DY
           COMPUTE T = DX * FUNCTION COS(CAM-YAW)
                     + DZ * FUNCTION SIN(CAM-YAW)
           COMPUTE DZ = DZ * FUNCTION COS(CAM-YAW)
                      - DX * FUNCTION SIN(CAM-YAW)
           MOVE T TO DX.

       HIT-THE-GROUND.
           COMPUTE T = CAM-Y / (0 - DY)
           COMPUTE GX = CAM-X + DX * T
           COMPUTE GZ = CAM-Z + DZ * T
      *    Which tile, and where in it, from 0 to 1.
           COMPUTE CX = FUNCTION INTEGER(GX / TILE)
           COMPUTE CZ = FUNCTION INTEGER(GZ / TILE)
           COMPUTE FX = GX / TILE - CX
           COMPUTE FZ = GZ / TILE - CZ
           COMPUTE DICE = FUNCTION FRACTION-PART(FUNCTION ABS(
                   FUNCTION SIN(CX * 12.9898 + CZ * 78.233) * 43758.5))
      *    Two shades, like squares on a board.
           IF FUNCTION MOD(CX + CZ, 2) = 0
               COMPUTE R = GROUND-R * 1.18
               COMPUTE G = GROUND-G * 1.18
               COMPUTE B = GROUND-B * 1.18
           ELSE
               MOVE GROUND-R TO R
               MOVE GROUND-G TO G
               MOVE GROUND-B TO B
           END-IF
      *    Punched holes: a column of a card, one in a few tiles.
           COMPUTE HOLE = 0
           IF DICE < HOLES
               IF FUNCTION ABS(FX - 0.5) < 0.12
                   AND FUNCTION ABS(FZ - 0.25 - 0.5 * DICE) < 0.20
                   MOVE 1 TO HOLE
               END-IF
           END-IF
           IF HOLE > 0
               COMPUTE R = R * 0.35
               COMPUTE G = G * 0.35
               COMPUTE B = B * 0.35
           END-IF
      *    The lines between tiles, thinner the further they are.
           COMPUTE FAR = FUNCTION MIN(1, T / 520)
           COMPUTE EDGE = FUNCTION MIN(FUNCTION MIN(FX, 1 - FX),
                          FUNCTION MIN(FZ, 1 - FZ))
           IF EDGE < 0.035 + 0.05 * FAR
               COMPUTE GLOW = GRID-GLOW * (1 - FAR * 0.8)
               COMPUTE R = R + (GRID-R - R) * GLOW
               COMPUTE G = G + (GRID-G - G) * GLOW
               COMPUTE B = B + (GRID-B - B) * GLOW
           END-IF
           COMPUTE FAR = FUNCTION MIN(1, FUNCTION MAX(0,
                         (T - 120) / 420))
           COMPUTE R = R + (FOG-R - R) * FAR
           COMPUTE G = G + (FOG-G - G) * FAR
           COMPUTE B = B + (FOG-B - B) * FAR.

       LOOK-UP.
           COMPUTE H = DY / FUNCTION SQRT(DX * DX + DY * DY + DZ * DZ)
           COMPUTE T = FUNCTION MIN(1, H * 2.2)
           COMPUTE R = FOG-R + (TOP-R - FOG-R) * T
           COMPUTE G = FOG-G + (TOP-G - FOG-G) * T
           COMPUTE B = FOG-B + (TOP-B - FOG-B) * T
      *    The sun, low on the horizon, in stripes.
           COMPUTE GLOW = FUNCTION SQRT((DX / DZ - 0.35) ** 2
                        + (H - 0.07) ** 2)
           IF GLOW < SUN-SIZE AND DZ > 0
               IF FUNCTION MOD(FUNCTION INTEGER(H * 260), 4) > 0
                   OR H > 0.08
                   COMPUTE T = 1 - GLOW / SUN-SIZE * 0.4
                   COMPUTE R = SUN-R * T
                   COMPUTE G = SUN-G * T
                   COMPUTE B = SUN-B * T
               END-IF
           ELSE
               COMPUTE T = FUNCTION MAX(0, 0.30 - GLOW) * 1.2
               COMPUTE R = R + SUN-R * T
               COMPUTE G = G + SUN-G * T
               COMPUTE B = B + SUN-B * T
           END-IF
      *    Hills far off, that turn with the camera but never come.
           COMPUTE RIDGE = HILLS * (0.55
                 + 0.30 * FUNCTION SIN(DX / DZ * 9.0 + 1.3)
                 + 0.15 * FUNCTION SIN(DX / DZ * 23.0)
                 + 0.08 * FUNCTION ABS(FUNCTION SIN(DX / DZ * 61.0)))
           IF H < RIDGE AND DZ > 0
               COMPUTE R = FOG-R * 0.55 + TOP-R * 0.25
               COMPUTE G = FOG-G * 0.55 + TOP-G * 0.25
               COMPUTE B = FOG-B * 0.55 + TOP-B * 0.25
           END-IF
      *    Stars where the sky is dark enough.
           COMPUTE DICE = FUNCTION FRACTION-PART(FUNCTION ABS(
                   FUNCTION SIN(FUNCTION INTEGER(DX / DZ * 260)
                 * 12.9898 + FUNCTION INTEGER(H * 260) * 78.233)
                 * 43758.5))
           IF DICE > STARS AND H > 0.18
               COMPUTE T = (DICE - STARS) / (1 - STARS)
               COMPUTE R = R + T * 0.8
               COMPUTE G = G + T * 0.8
               COMPUTE B = B + T * 0.9
           END-IF.

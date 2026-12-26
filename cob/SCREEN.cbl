       IDENTIFICATION DIVISION.
       PROGRAM-ID. SCREEN.
      *----------------------------------------------------------------
      * The last program of every frame, CALLed once for every pixel.
      * It takes the picture the others drew on PLATE and prints it as
      * a games console of 1993 would: few colours, dithered, with
      * scan lines. Then it puts the instruments on top: the shield
      * and the hull, the score, the sight, the name of the commit in
      * your sights, and ORIGIN's shield when it comes.
      *----------------------------------------------------------------
       DATA DIVISION.
       WORKING-STORAGE SECTION.
      * Change these while it plays.
       01 SHADES               COMP-1 VALUE 22.
          88 SHADES-RANGE      VALUE 2 THRU 64.
       01 DITHER               COMP-1 VALUE 0.9.
          88 DITHER-RANGE      VALUE 0 THRU 2.
       01 SCAN-LINES           COMP-1 VALUE 0.12.
          88 SCAN-LINES-RANGE  VALUE 0 THRU 0.8.
       01 VIGNETTE             COMP-1 VALUE 0.35.
          88 VIGNETTE-RANGE    VALUE 0 THRU 1.
       01 HUD-R                COMP-1 VALUE 0.55.
          88 HUD-R-RANGE       VALUE 0 THRU 1.
       01 HUD-G                COMP-1 VALUE 1.0.
          88 HUD-G-RANGE       VALUE 0 THRU 1.
       01 HUD-B                COMP-1 VALUE 0.45.
          88 HUD-B-RANGE       VALUE 0 THRU 1.
       01 WORD-SHIELD          PIC X(6) VALUE "SHIELD".
       01 WORD-HULL            PIC X(4) VALUE "HULL".
       LOCAL-STORAGE SECTION.
       01 PX                   COMP-1.
       01 PY                   COMP-1.
       01 SX                   COMP-1.
       01 COL-NO               PIC S9(9) COMP-5.
       01 ROW-NO               PIC S9(9) COMP-5.
       01 R                    COMP-1.
       01 G                    COMP-1.
       01 B                    COMP-1.
       01 T                    COMP-1.
       01 D                    COMP-1.
       01 K                    COMP-1.
       01 BAYER                COMP-1.
       01 DOT-X                PIC S9(9) COMP-5.
       01 DOT-Y                PIC S9(9) COMP-5.
       01 X0                   COMP-1.
       01 Y0                   COMP-1.
       01 W                    COMP-1.
       01 PART                 COMP-1.
       01 BAR-R                COMP-1.
       01 BAR-G                COMP-1.
       01 BAR-B                COMP-1.
       01 HX                   COMP-1.
       01 HY                   COMP-1.
       01 HQ                   COMP-1.
       01 HR                   COMP-1.
       01 INK                  COMP-1.
       01 SHADOW               COMP-1.
       01 BIG                  COMP-1.
       01 SPOT.
          05 SPOT-X            COMP-1.
          05 SPOT-Y            COMP-1.
       LINKAGE SECTION.
       COPY CAMERA.
       01 HUD.
          05 SHIELD-NOW        COMP-1.
          05 SHIELD-MAX        COMP-1.
          05 HULL-NOW          COMP-1.
          05 HULL-MAX          COMP-1.
          05 HURT              COMP-1.
          05 GLITCH            COMP-1.
          05 RET-X             COMP-1.
          05 RET-Y             COMP-1.
          05 RET2-X            COMP-1.
          05 RET2-Y            COMP-1.
          05 LOCK-X            COMP-1.
          05 LOCK-Y            COMP-1.
          05 LOCK-SIZE         COMP-1.
          05 LOCK-RED          COMP-1.
          05 BOSS-ON           COMP-1.
          05 BOSS-SHIELD-PART  COMP-1.
          05 BOSS-HULL-PART    COMP-1.
          05 BUBBLE-X          COMP-1.
          05 BUBBLE-Y          COMP-1.
          05 BUBBLE-R          COMP-1.
          05 BUBBLE-HIT        COMP-1.
          05 BANNER-AGE        COMP-1.
          05 FADE              COMP-1.
          05 HUD-ON            COMP-1.
       01 HUD-WORDS.
          05 SCORE-TEXT        PIC X(12).
          05 INFO-TEXT         PIC X(22).
          05 LABEL-TEXT        PIC X(40).
          05 LABEL-SUB         PIC X(40).
          05 BANNER-TEXT       PIC X(24).
          05 BANNER-SUB        PIC X(40).
          05 BOSS-TEXT         PIC X(30).
          05 STATUS-TEXT       PIC X(30).
       01 PLATE.
          05 PLATE-ROW         OCCURS 1080.
             10 PLATE-COL      OCCURS 1920.
                15 PLATE-R     COMP-1.
                15 PLATE-G     COMP-1.
                15 PLATE-B     COMP-1.
       01 PIXEL.
          05 PIXEL-X           COMP-1.
          05 PIXEL-Y           COMP-1.
       01 COLOR-OUT.
          05 OUT-R             COMP-1.
          05 OUT-G             COMP-1.
          05 OUT-B             COMP-1.
       PROCEDURE DIVISION USING CAMERA HUD HUD-WORDS PLATE PIXEL
                                COLOR-OUT.
       MAIN-LINE.
           COMPUTE PX = FUNCTION INTEGER(PIXEL-X)
           COMPUTE PY = FUNCTION INTEGER(PIXEL-Y)
           PERFORM READ-THE-PLATE
           PERFORM BUBBLE
           PERFORM PRINT-IT
           IF HUD-ON > 0
               PERFORM SIGHTS
               PERFORM BARS
               IF BOSS-ON > 0
                   PERFORM BOSS-BARS
               END-IF
           END-IF
           PERFORM LETTERING
           COMPUTE OUT-R = R * FADE
           COMPUTE OUT-G = G * FADE
           COMPUTE OUT-B = B * FADE
           GOBACK.

       READ-THE-PLATE.
      *    A merged commit whose CI failed shakes a few lines sideways.
           MOVE PX TO SX
           IF GLITCH > 0
               COMPUTE T = FUNCTION FRACTION-PART(FUNCTION ABS(
                   FUNCTION SIN(FUNCTION INTEGER(PY / 3) * 91.7
                 + FUNCTION INTEGER(CLOCK * 14) * 13.1) * 43758.5))
               IF T < 0.05 * GLITCH
                   COMPUTE SX = PX + (T * 400 - 10) * GLITCH
               END-IF
           END-IF
           COMPUTE COL-NO = 1 + FUNCTION MAX(0,
                   FUNCTION MIN(SCREEN-W - 1, SX))
           COMPUTE ROW-NO = 1 + FUNCTION MAX(0,
                   FUNCTION MIN(SCREEN-H - 1, PY))
           MOVE PLATE-R(ROW-NO, COL-NO) TO R
           MOVE PLATE-G(ROW-NO, COL-NO) TO G
           MOVE PLATE-B(ROW-NO, COL-NO) TO B.

       BUBBLE.
      *    ORIGIN's shield: a dome of hexagons, brightest at the rim.
           IF BUBBLE-R > 1
               COMPUTE D = FUNCTION SQRT((PX - BUBBLE-X) ** 2
                         + (PY - BUBBLE-Y) ** 2) / BUBBLE-R
               IF D < 1
                   COMPUTE HX = (PX - BUBBLE-X) / BUBBLE-R * 9
                   COMPUTE HY = (PY - BUBBLE-Y) / BUBBLE-R * 9
                   COMPUTE HQ = HX * 0.57735 * 2
                   COMPUTE HR = HY - HX * 0.57735
                   COMPUTE T = FUNCTION MIN(
                       FUNCTION MIN(FUNCTION ABS(
                       FUNCTION FRACTION-PART(HQ + 100) - 0.5),
                       FUNCTION ABS(FUNCTION FRACTION-PART(HR + 100)
                       - 0.5)), FUNCTION ABS(FUNCTION FRACTION-PART(
                       HQ + HR + 100) - 0.5))
                   COMPUTE K = (0.10 + 0.9 * D ** 6)
                             * (0.6 + 0.4 * BUBBLE-HIT)
                   IF T > 0.43
                       COMPUTE K = K + 0.35 + 0.5 * BUBBLE-HIT
                   END-IF
                   COMPUTE R = R + 0.30 * K
                   COMPUTE G = G + 0.55 * K
                   COMPUTE B = B + 1.00 * K
               END-IF
           END-IF.

       PRINT-IT.
      *    A 4 by 4 Bayer matrix: the dither of the day.
           COMPUTE DOT-X = FUNCTION MOD(PX, 4)
           COMPUTE DOT-Y = FUNCTION MOD(PY, 4)
           COMPUTE BAYER = FUNCTION MOD(DOT-X * 2 + DOT-Y * 3, 4) * 4
                         + FUNCTION MOD(DOT-X + DOT-Y * 2, 4)
           COMPUTE BAYER = (FUNCTION MOD(BAYER * 7, 16) + 0.5) / 16
                         - 0.5
           COMPUTE R = FUNCTION INTEGER(FUNCTION MIN(1,
                   FUNCTION MAX(0, R)) * SHADES + 0.5 + BAYER * DITHER)
                   / SHADES
           COMPUTE G = FUNCTION INTEGER(FUNCTION MIN(1,
                   FUNCTION MAX(0, G)) * SHADES + 0.5 + BAYER * DITHER)
                   / SHADES
           COMPUTE B = FUNCTION INTEGER(FUNCTION MIN(1,
                   FUNCTION MAX(0, B)) * SHADES + 0.5 + BAYER * DITHER)
                   / SHADES
           IF FUNCTION MOD(PY, 2) = 1
               COMPUTE R = R * (1 - SCAN-LINES)
               COMPUTE G = G * (1 - SCAN-LINES)
               COMPUTE B = B * (1 - SCAN-LINES)
           END-IF
           COMPUTE D = ((PX / SCREEN-W - 0.5) ** 2
                     + (PY / SCREEN-H - 0.5) ** 2) * 2
           COMPUTE T = 1 - VIGNETTE * D
           COMPUTE R = R * T + HURT * D * 1.6
           COMPUTE G = G * T
           COMPUTE B = B * T.

       SIGHTS.
      *    Two squares ahead of the nose: the near one and the far one.
           COMPUTE D = FUNCTION MAX(FUNCTION ABS(PX - RET-X),
                       FUNCTION ABS(PY - RET-Y))
           IF D > 6.5 AND D < 8
               PERFORM HUD-INK
           END-IF
           COMPUTE D = FUNCTION MAX(FUNCTION ABS(PX - RET2-X),
                       FUNCTION ABS(PY - RET2-Y))
           IF D > 3.5 AND D < 4.8
               PERFORM HUD-INK
           END-IF
      *    Corners round the commit in your sights.
           IF LOCK-SIZE > 0
               COMPUTE HX = FUNCTION ABS(PX - LOCK-X)
               COMPUTE HY = FUNCTION ABS(PY - LOCK-Y)
               IF FUNCTION MAX(HX, HY) < LOCK-SIZE + 1
                   AND FUNCTION MAX(HX, HY) > LOCK-SIZE - 1
                   AND FUNCTION MIN(HX, HY) > LOCK-SIZE * 0.55
                   IF LOCK-RED > 0
                       MOVE 1 TO R
                       MOVE 0.25 TO G
                       MOVE 0.2 TO B
                   ELSE
                       PERFORM HUD-INK
                   END-IF
               END-IF
           END-IF.

       BARS.
      *    Bottom left: the shield over the hull.
           MOVE 10 TO X0
           MOVE 22 TO Y0
           COMPUTE W = FUNCTION MIN(150, FUNCTION MAX(40,
                       SHIELD-MAX * 0.9))
           COMPUTE PART = SHIELD-NOW / FUNCTION MAX(1, SHIELD-MAX)
           MOVE 0.35 TO BAR-R
           MOVE 0.85 TO BAR-G
           MOVE 1.00 TO BAR-B
           PERFORM ONE-BAR
           MOVE 10 TO Y0
           COMPUTE W = FUNCTION MIN(150, FUNCTION MAX(40,
                       HULL-MAX * 0.9))
           COMPUTE PART = HULL-NOW / FUNCTION MAX(1, HULL-MAX)
           MOVE 1.00 TO BAR-R
           MOVE 0.62 TO BAR-G
           MOVE 0.15 TO BAR-B
           IF PART < 0.3 AND FUNCTION MOD(
                   FUNCTION INTEGER(CLOCK * 4), 2) = 0
               MOVE 1.00 TO BAR-R
               MOVE 0.15 TO BAR-G
               MOVE 0.10 TO BAR-B
           END-IF
           PERFORM ONE-BAR.

       BOSS-BARS.
           COMPUTE W = FUNCTION MIN(260, SCREEN-W * 0.55)
           COMPUTE X0 = (SCREEN-W - W) / 2
           COMPUTE Y0 = SCREEN-H - 52
           MOVE BOSS-SHIELD-PART TO PART
           MOVE 0.55 TO BAR-R
           MOVE 0.75 TO BAR-G
           MOVE 1.00 TO BAR-B
           PERFORM ONE-BAR
           COMPUTE Y0 = SCREEN-H - 60
           MOVE BOSS-HULL-PART TO PART
           MOVE 1.00 TO BAR-R
           MOVE 0.25 TO BAR-G
           MOVE 0.30 TO BAR-B
           PERFORM ONE-BAR.

       ONE-BAR.
      *    Cut into cells, with a dark rim; more than full glows white.
           IF PX >= X0 - 1 AND PX <= X0 + W AND PY >= Y0 - 1
                   AND PY <= Y0 + 6
               MOVE 0.04 TO R
               MOVE 0.05 TO G
               MOVE 0.09 TO B
               IF PX >= X0 AND PX < X0 + W - 1 AND PY >= Y0
                       AND PY < Y0 + 5
                   IF (PX - X0) / (W - 1) < PART
                       AND FUNCTION MOD(PX - X0, 4) < 3
                       MOVE BAR-R TO R
                       MOVE BAR-G TO G
                       MOVE BAR-B TO B
                       IF PY = Y0 + 4
                           COMPUTE R = R + (1 - R) * 0.6
                           COMPUTE G = G + (1 - G) * 0.6
                           COMPUTE B = B + (1 - B) * 0.6
                       END-IF
                       IF PART > 1
                           COMPUTE T = 0.5 + 0.5 * FUNCTION SIN(
                                   CLOCK * 8 + PX * 0.2)
                           COMPUTE R = R + (1 - R) * T
                           COMPUTE G = G + (1 - G) * T
                           COMPUTE B = B + (1 - B) * T
                       END-IF
                   END-IF
               END-IF
           END-IF.

       LETTERING.
      *    Each line of text has a shadow one pixel down and right.
           MOVE 1 TO BIG
           IF HUD-ON > 0
               PERFORM INSTRUMENT-WORDS
           END-IF
           IF BANNER-AGE >= 0 AND BANNER-AGE < 3.2
               PERFORM BANNER-WORDS
           END-IF
           MOVE 1 TO BIG
           COMPUTE X0 = FUNCTION INTEGER((SCREEN-W - 30 * 8) / 2)
           MOVE 8 TO Y0
           IF PY >= Y0 - 2 AND PY < Y0 + 9
               PERFORM PLACE-SPOT
               CALL "DRAW-TEXT" USING STATUS-TEXT SPOT INK
               PERFORM SHADOW-SPOT
               CALL "DRAW-TEXT" USING STATUS-TEXT SPOT SHADOW
               PERFORM INK-BANNER
           END-IF.

       INSTRUMENT-WORDS.
           MOVE 10 TO X0
           COMPUTE Y0 = SCREEN-H - 16
           IF PY >= Y0 - 2 AND PY < Y0 + 9 AND PX < X0 + 12 * 8 + 2
               PERFORM PLACE-SPOT
               CALL "DRAW-TEXT" USING SCORE-TEXT SPOT INK
               PERFORM SHADOW-SPOT
               CALL "DRAW-TEXT" USING SCORE-TEXT SPOT SHADOW
               PERFORM INK-IT
           END-IF
           COMPUTE Y0 = SCREEN-H - 27
           IF PY >= Y0 - 2 AND PY < Y0 + 9 AND PX < X0 + 22 * 8 + 2
               PERFORM PLACE-SPOT
               CALL "DRAW-TEXT" USING INFO-TEXT SPOT INK
               PERFORM SHADOW-SPOT
               CALL "DRAW-TEXT" USING INFO-TEXT SPOT SHADOW
               PERFORM INK-IT
           END-IF
           MOVE 10 TO X0
           COMPUTE Y0 = 30
           IF PY >= Y0 - 2 AND PY < Y0 + 9 AND PX < X0 + 50
               PERFORM PLACE-SPOT
               CALL "DRAW-TEXT" USING WORD-SHIELD SPOT INK
               PERFORM SHADOW-SPOT
               CALL "DRAW-TEXT" USING WORD-SHIELD SPOT SHADOW
               PERFORM INK-IT
           END-IF
           COMPUTE X0 = 14 + FUNCTION MIN(150, FUNCTION MAX(40,
                        HULL-MAX * 0.9))
           MOVE 9 TO Y0
           IF PY >= Y0 - 2 AND PY < Y0 + 9 AND PX >= X0 - 2
                   AND PX < X0 + 36
               PERFORM PLACE-SPOT
               CALL "DRAW-TEXT" USING WORD-HULL SPOT INK
               PERFORM SHADOW-SPOT
               CALL "DRAW-TEXT" USING WORD-HULL SPOT SHADOW
               PERFORM INK-IT
           END-IF
           IF LOCK-SIZE > 0
               COMPUTE X0 = FUNCTION INTEGER(LOCK-X - 20 * 8)
               COMPUTE X0 = FUNCTION MAX(4, FUNCTION MIN(
                       SCREEN-W - 40 * 8 - 4, X0))
               COMPUTE Y0 = FUNCTION INTEGER(LOCK-Y + LOCK-SIZE + 13)
               IF PY >= Y0 - 2 AND PY < Y0 + 9
                   PERFORM PLACE-SPOT
                   CALL "DRAW-TEXT" USING LABEL-TEXT SPOT INK
                   PERFORM SHADOW-SPOT
                   CALL "DRAW-TEXT" USING LABEL-TEXT SPOT SHADOW
                   PERFORM INK-LABEL
               END-IF
               COMPUTE Y0 = Y0 - 10
               IF PY >= Y0 - 2 AND PY < Y0 + 9
                   PERFORM PLACE-SPOT
                   CALL "DRAW-TEXT" USING LABEL-SUB SPOT INK
                   PERFORM SHADOW-SPOT
                   CALL "DRAW-TEXT" USING LABEL-SUB SPOT SHADOW
                   PERFORM INK-IT
               END-IF
           END-IF
           IF BOSS-ON > 0
               COMPUTE X0 = FUNCTION INTEGER((SCREEN-W - 30 * 8) / 2)
               COMPUTE Y0 = SCREEN-H - 43
               IF PY >= Y0 - 2 AND PY < Y0 + 9
                   PERFORM PLACE-SPOT
                   CALL "DRAW-TEXT" USING BOSS-TEXT SPOT INK
                   PERFORM SHADOW-SPOT
                   CALL "DRAW-TEXT" USING BOSS-TEXT SPOT SHADOW
                   PERFORM INK-IT
               END-IF
           END-IF.

       BANNER-WORDS.
           MOVE 2 TO BIG
           COMPUTE X0 = FUNCTION INTEGER((SCREEN-W - 24 * 16) / 2)
           COMPUTE Y0 = FUNCTION INTEGER(SCREEN-H * 0.66)
           IF PY >= Y0 - 2 AND PY < Y0 + 18
               PERFORM PLACE-SPOT
               CALL "DRAW-TEXT" USING BANNER-TEXT SPOT INK
               PERFORM SHADOW-SPOT
               CALL "DRAW-TEXT" USING BANNER-TEXT SPOT SHADOW
               PERFORM INK-BANNER
           END-IF
           MOVE 1 TO BIG
           COMPUTE X0 = FUNCTION INTEGER((SCREEN-W - 40 * 8) / 2)
           COMPUTE Y0 = FUNCTION INTEGER(SCREEN-H * 0.66) - 14
           IF PY >= Y0 - 2 AND PY < Y0 + 9
               PERFORM PLACE-SPOT
               CALL "DRAW-TEXT" USING BANNER-SUB SPOT INK
               PERFORM SHADOW-SPOT
               CALL "DRAW-TEXT" USING BANNER-SUB SPOT SHADOW
               PERFORM INK-BANNER
           END-IF.

       PLACE-SPOT.
           COMPUTE SPOT-X = (PX - X0) / (8 * BIG)
           COMPUTE SPOT-Y = (PY - Y0) / (8 * BIG)
           MOVE 0 TO INK
           MOVE 0 TO SHADOW.

       SHADOW-SPOT.
           COMPUTE SPOT-X = (PX - X0 - BIG) / (8 * BIG)
           COMPUTE SPOT-Y = (PY - Y0 + BIG) / (8 * BIG).

       INK-IT.
           IF SHADOW > 0.5
               COMPUTE R = R * 0.15
               COMPUTE G = G * 0.15
               COMPUTE B = B * 0.18
           END-IF
           IF INK > 0.5
               MOVE 0.96 TO R
               MOVE 0.96 TO G
               MOVE 0.88 TO B
           END-IF.

       INK-LABEL.
           IF SHADOW > 0.5
               COMPUTE R = R * 0.15
               COMPUTE G = G * 0.15
               COMPUTE B = B * 0.18
           END-IF
           IF INK > 0.5
               IF LOCK-RED > 0
                   MOVE 1.00 TO R
                   MOVE 0.35 TO G
                   MOVE 0.30 TO B
               ELSE
                   PERFORM HUD-INK
               END-IF
           END-IF.

       INK-BANNER.
           IF SHADOW > 0.5
               COMPUTE R = R * 0.15
               COMPUTE G = G * 0.15
               COMPUTE B = B * 0.18
           END-IF
           IF INK > 0.5
               MOVE 1.00 TO R
               MOVE 0.80 TO G
               MOVE 0.25 TO B
           END-IF.

       HUD-INK.
           MOVE HUD-R TO R
           MOVE HUD-G TO G
           MOVE HUD-B TO B.

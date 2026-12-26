       IDENTIFICATION DIVISION.
       PROGRAM-ID. SPARK.
      *----------------------------------------------------------------
      * One spark: a square of light with a hot middle, added to the
      * picture, so that sparks on top of sparks burn brighter.
      *----------------------------------------------------------------
       DATA DIVISION.
       LOCAL-STORAGE SECTION.
       01 D                    COMP-1.
       01 HOT                  COMP-1.
       LINKAGE SECTION.
       01 GLOW.
          05 GLOW-R            COMP-1.
          05 GLOW-G            COMP-1.
          05 GLOW-B            COMP-1.
          05 GLOW-LIFE         COMP-1.
       01 POINT-AT.
          05 POINT-X           COMP-1.
          05 POINT-Y           COMP-1.
       01 PLATE-OUT.
          05 OUT-R             COMP-1.
          05 OUT-G             COMP-1.
          05 OUT-B             COMP-1.
          05 OUT-A             COMP-1.
       PROCEDURE DIVISION USING GLOW POINT-AT PLATE-OUT.
       MAIN-LINE.
           COMPUTE D = FUNCTION MAX(FUNCTION ABS(POINT-X - 0.5),
                       FUNCTION ABS(POINT-Y - 0.5)) * 2
           COMPUTE HOT = FUNCTION MAX(0, 1 - D) ** 2 * 1.6
           COMPUTE OUT-R = GLOW-R * HOT + HOT * HOT * 0.25
           COMPUTE OUT-G = GLOW-G * HOT + HOT * HOT * 0.25
           COMPUTE OUT-B = GLOW-B * HOT + HOT * HOT * 0.25
           MOVE GLOW-LIFE TO OUT-A
           GOBACK.

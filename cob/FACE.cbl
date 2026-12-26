       IDENTIFICATION DIVISION.
       PROGRAM-ID. FACE.
      *----------------------------------------------------------------
      * One triangle of a ship: the flat colour HULLS worked out for
      * it, faded into the fog the further away it is.
      *----------------------------------------------------------------
       DATA DIVISION.
       LINKAGE SECTION.
       COPY CAMERA.
       01 FACE.
          05 FACE-R            COMP-1.
          05 FACE-G            COMP-1.
          05 FACE-B            COMP-1.
          05 FACE-FOG          COMP-1.
       01 PLATE-OUT.
          05 OUT-R             COMP-1.
          05 OUT-G             COMP-1.
          05 OUT-B             COMP-1.
       PROCEDURE DIVISION USING CAMERA FACE PLATE-OUT.
       MAIN-LINE.
           COMPUTE OUT-R = FACE-R + (FOG-R - FACE-R) * FACE-FOG
           COMPUTE OUT-G = FACE-G + (FOG-G - FACE-G) * FACE-FOG
           COMPUTE OUT-B = FACE-B + (FOG-B - FACE-B) * FACE-FOG
           GOBACK.

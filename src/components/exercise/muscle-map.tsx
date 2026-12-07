"use client";
import { useState } from "react";
import { Badge, Button } from "@/components/ui";
import type { MuscleGroup } from "@/types";
const frontPaths: [MuscleGroup, string][] = [
  ["Shoulders", "M70 69 Q54 68 49 88 L66 97 77 81 Z"],
  ["Shoulders", "M150 69 Q166 68 171 88 L154 97 143 81 Z"],
  ["Chest", "M79 76 Q91 71 107 80 L107 107 Q90 112 74 97 Z"],
  ["Chest", "M141 76 Q129 71 113 80 L113 107 Q130 112 146 97 Z"],
  ["Biceps", "M51 94 L65 100 61 128 46 132 Q43 110 51 94 Z"],
  ["Biceps", "M169 94 L155 100 159 128 174 132 Q177 110 169 94 Z"],
  ["Forearms", "M45 137 L60 134 53 172 40 182 Q35 166 45 137 Z"],
  ["Forearms", "M175 137 L160 134 167 172 180 182 Q185 166 175 137 Z"],
  ["Abs", "M91 113 L106 114 106 159 94 160 88 143 Z"],
  ["Abs", "M129 113 L114 114 114 159 126 160 132 143 Z"],
  ["Core", "M76 105 L85 113 83 147 89 166 76 171 69 140 Z"],
  ["Core", "M144 105 L135 113 137 147 131 166 144 171 151 140 Z"],
  ["Pelvic floor", "M90 170 L130 170 119 186 101 186 Z"],
  ["Quadriceps", "M78 186 L100 190 105 218 98 260 78 261 71 220 Z"],
  ["Quadriceps", "M142 186 L120 190 115 218 122 260 142 261 149 220 Z"],
  ["Calves", "M80 278 L96 278 94 322 82 342 76 314 Z"],
  ["Calves", "M140 278 L124 278 126 322 138 342 144 314 Z"],
  ["Grip", "M35 188 L48 181 50 197 43 209 34 203 Z"],
  ["Grip", "M185 188 L172 181 170 197 177 209 186 203 Z"],
];
const backPaths: [MuscleGroup, string][] = [
  ["Traps", "M92 61 L105 69 108 105 89 92 77 76 Z"],
  ["Traps", "M128 61 L115 69 112 105 131 92 143 76 Z"],
  ["Shoulders", "M70 70 Q52 67 48 90 L64 96 78 80 Z"],
  ["Shoulders", "M150 70 Q168 67 172 90 L156 96 142 80 Z"],
  ["Triceps", "M49 99 L65 101 62 131 46 133 Q44 115 49 99 Z"],
  ["Triceps", "M171 99 L155 101 158 131 174 133 Q176 115 171 99 Z"],
  ["Back", "M76 91 L101 109 104 151 87 167 75 144 69 111 Z"],
  ["Back", "M144 91 L119 109 116 151 133 167 145 144 151 111 Z"],
  ["Core", "M97 155 L106 153 106 177 94 177 Z"],
  ["Core", "M123 155 L114 153 114 177 126 177 Z"],
  ["Forearms", "M45 139 L60 136 53 174 40 183 Q35 165 45 139 Z"],
  ["Forearms", "M175 139 L160 136 167 174 180 183 Q185 165 175 139 Z"],
  ["Glutes", "M78 175 Q94 174 107 184 L107 207 Q93 215 75 202 Z"],
  ["Glutes", "M142 175 Q126 174 113 184 L113 207 Q127 215 145 202 Z"],
  ["Hamstrings", "M76 211 L102 217 99 263 79 263 72 237 Z"],
  ["Hamstrings", "M144 211 L118 217 121 263 141 263 148 237 Z"],
  ["Calves", "M80 276 Q92 272 97 280 L95 317 85 334 77 313 Z"],
  ["Calves", "M140 276 Q128 272 123 280 L125 317 135 334 143 313 Z"],
  ["Grip", "M35 188 L48 181 50 197 43 209 34 203 Z"],
  ["Grip", "M185 188 L172 181 170 197 177 209 186 203 Z"],
];
export function MuscleMap({
  primary,
  secondary = [],
}: {
  primary: MuscleGroup[];
  secondary?: MuscleGroup[];
}) {
  const [back, setBack] = useState(
    primary.some((m) =>
      ["Back", "Hamstrings", "Glutes", "Traps"].includes(m),
    ) && !primary.includes("Chest"),
  );
  const fill = (muscle: MuscleGroup) =>
    primary.includes(muscle)
      ? "#C4ED65"
      : secondary.includes(muscle)
        ? "#dba95c"
        : "#42463f";
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-medium">Target muscle map</p>
        <div className="flex gap-1">
          <Button
            size="sm"
            variant={back ? "ghost" : "secondary"}
            onClick={() => setBack(false)}
          >
            Front
          </Button>
          <Button
            size="sm"
            variant={back ? "secondary" : "ghost"}
            onClick={() => setBack(true)}
          >
            Back
          </Button>
        </div>
      </div>
      <svg
        viewBox="0 0 220 380"
        className="h-72 w-full mt-4"
        role="img"
        aria-label={`${back ? "Back" : "Front"} schematic muscle map. Primary: ${primary.join(", ")}. Secondary: ${secondary.join(", ") || "none listed"}.`}
      >
        <ellipse cx="110" cy="34" rx="19" ry="25" fill="#53574f" />
        <path
          d="M99 57 L99 65 76 70 Q57 63 49 82 L36 126 32 178 24 195 30 212 43 216 54 194 64 153 68 119 75 159 70 181 66 211 70 263 72 294 75 340 70 360 Q82 367 96 362 L100 331 105 288 110 241 115 288 120 331 124 362 Q138 367 150 360 L145 340 148 294 150 263 154 211 150 181 145 159 152 119 156 153 166 194 177 216 190 212 196 195 188 178 184 126 171 82 Q163 63 144 70 L121 65 121 57 Z"
          fill="#333730"
          stroke="#666c60"
          strokeWidth="1.2"
        />
        {(back ? backPaths : frontPaths).map(([muscle, path], i) => (
          <path
            key={`${muscle}-${i}`}
            d={path}
            fill={fill(muscle)}
            stroke="#252821"
            strokeWidth="1.3"
          >
            <title>
              {muscle}
              {primary.includes(muscle)
                ? " · primary"
                : secondary.includes(muscle)
                  ? " · secondary"
                  : ""}
            </title>
          </path>
        ))}
      </svg>
      <div className="flex justify-center gap-4 text-xs text-muted">
        <span className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-primary" />
          Primary
        </span>
        <span className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-[#dba95c]" />
          Secondary
        </span>
      </div>
      <p className="text-xs text-muted mt-3 text-center">
        Static schematic for orientation. This is not an exercise demonstration.
      </p>
      <div className="flex flex-wrap justify-center gap-1 mt-3">
        {primary.map((m) => (
          <Badge key={m}>{m}</Badge>
        ))}
      </div>
    </div>
  );
}

import type {
  Exercise,
  ExerciseAnimation,
  MuscleGroup,
  MeasurementType,
} from "@/types";
const createdAt = "2026-01-01T00:00:00.000Z";
export const muscleGroups: MuscleGroup[] = [
  "Chest",
  "Back",
  "Shoulders",
  "Triceps",
  "Biceps",
  "Forearms",
  "Traps",
  "Quadriceps",
  "Hamstrings",
  "Glutes",
  "Calves",
  "Abs",
  "Core",
  "Grip",
  "Mobility",
  "Flexibility",
  "Balance",
  "Cardio",
  "Pelvic floor",
];
type Entry = [
  string,
  string,
  MuscleGroup[],
  string,
  string,
  string?,
  MeasurementType?,
  boolean?,
];
const entries: Entry[] = [
  [
    "bench-press",
    "Barbell bench press",
    ["Chest"],
    "Barbell",
    "Lie on a bench with eyes below the bar, feet planted and shoulder blades supported.",
    "Unrack over your shoulders. Lower with control to the lower chest with wrists stacked. Press up while keeping feet planted and shoulders stable.",
  ],
  [
    "incline-press",
    "Incline dumbbell press",
    ["Chest", "Shoulders"],
    "Dumbbells",
    "Set the bench to a comfortable low incline; plant your feet and support both shoulders.",
    "Bring the dumbbells beside your upper chest. Press upward without banging the weights together. Lower slowly with forearms close to vertical.",
  ],
  [
    "overhead-press",
    "Overhead press",
    ["Shoulders"],
    "Barbell",
    "Stand with feet hip-width, ribs stacked over pelvis and bar at upper chest.",
    "Brace your trunk. Press the bar overhead, moving your head gently out of its path. Finish balanced and lower under control.",
  ],
  [
    "lateral-raise",
    "Dumbbell lateral raise",
    ["Shoulders"],
    "Dumbbells",
    "Stand tall with soft elbows and dumbbells beside your thighs.",
    "Raise your arms in a comfortable plane slightly forward of your sides. Stop around shoulder height. Lower without swinging.",
  ],
  [
    "rope-pushdown",
    "Rope pushdown",
    ["Triceps"],
    "Cable",
    "Stand facing a high cable with the rope held near your lower chest and elbows by your sides.",
    "Extend your elbows and gently separate the rope ends. Keep the upper arms steady. Return slowly without shrugging.",
  ],
  [
    "hanging-leg-raise",
    "Hanging leg raise",
    ["Abs", "Core"],
    "Pull-up bar",
    "Use a secure bar, an active shoulder position and a comfortable overhand grip.",
    "Exhale and lift your knees or legs without swinging. Curl the pelvis gently. Lower with control; use a supported knee raise if needed.",
    "bodyweight",
  ],
  [
    "pull-up",
    "Pull-up",
    ["Back"],
    "Pull-up bar",
    "Hold a secure bar with an overhand grip and begin in a comfortable active hang.",
    "Draw your elbows down and lift your chest toward the bar. Avoid kipping. Lower under control through a comfortable range.",
    "bodyweight",
  ],
  [
    "barbell-row",
    "Barbell row",
    ["Back", "Traps"],
    "Barbell",
    "Hinge at the hips with knees soft and a braced trunk; hold the bar below your shoulders.",
    "Pull toward your lower ribs with elbows moving back. Keep the torso steady. Lower slowly without rounding your back.",
  ],
  [
    "face-pull",
    "Face pull",
    ["Shoulders", "Traps"],
    "Cable",
    "Set a rope cable near eye level; stand balanced with a light load.",
    "Pull the rope toward your face, separating your hands. Keep neck relaxed and ribs stacked. Return slowly.",
  ],
  [
    "hammer-curl",
    "Hammer curl",
    ["Biceps", "Forearms"],
    "Dumbbells",
    "Stand or sit tall, dumbbells at your sides with palms facing inward.",
    "Bend the elbows while keeping the upper arms still. Lower fully under control. Avoid swinging the torso.",
  ],
  [
    "reverse-curl",
    "Reverse curl",
    ["Forearms", "Biceps"],
    "EZ bar",
    "Hold a light bar with palms down and wrists in a comfortable straight position.",
    "Curl by bending the elbows. Keep wrists steady. Lower slowly and reduce weight if your wrists become uncomfortable.",
  ],
  [
    "farmers-carry",
    "Farmer’s carry",
    ["Grip", "Traps", "Core"],
    "Dumbbells",
    "Pick up two manageable weights with a hip hinge and stand tall.",
    "Walk with short controlled steps and steady breathing. Keep shoulders level. Set the weights down with control.",
    "time",
  ],
  [
    "back-squat",
    "Barbell back squat",
    ["Quadriceps", "Glutes"],
    "Barbell",
    "Set rack safeties and position the bar securely across your upper back; choose a comfortable stance.",
    "Brace before each repetition. Bend at hips and knees to a controlled, comfortable depth. Drive through the whole foot and stand tall.",
  ],
  [
    "romanian-deadlift",
    "Romanian deadlift",
    ["Hamstrings", "Glutes"],
    "Barbell",
    "Stand with the bar near your thighs, knees soft and trunk braced.",
    "Push your hips back while keeping the bar close. Stop before losing back position. Drive your hips forward to stand without leaning back.",
  ],
  [
    "leg-press",
    "Leg press",
    ["Quadriceps", "Glutes"],
    "Machine",
    "Adjust the seat so your back stays supported and feet sit firmly on the platform.",
    "Release the safeties. Bend knees only as far as your pelvis stays supported. Press smoothly without snapping your knees straight.",
  ],
  [
    "seated-leg-curl",
    "Seated leg curl",
    ["Hamstrings"],
    "Machine",
    "Align your knees with the machine pivot and adjust pads securely without pinching.",
    "Curl the pad down by bending your knees. Pause briefly. Return slowly without lifting your hips.",
  ],
  [
    "seated-calf-raise",
    "Seated calf raise",
    ["Calves"],
    "Machine",
    "Place the balls of your feet on the platform with pads secure over your thighs.",
    "Raise your heels through a comfortable range. Pause and lower slowly. Avoid bouncing at the bottom.",
  ],
  [
    "side-plank",
    "Side plank",
    ["Core"],
    "Bodyweight",
    "Lie on your side with elbow below your shoulder; use bent knees if needed.",
    "Lift your hips into a long line. Breathe steadily. Lower if you lose position. Repeat on both sides.",
    "time",
    true,
  ],
  [
    "chin-up",
    "Chin-up",
    ["Back", "Biceps"],
    "Pull-up bar",
    "Hold a secure bar with palms facing you at a comfortable width.",
    "Pull your chest toward the bar while keeping your body steady. Lower slowly. Use assistance if you cannot control the descent.",
    "bodyweight",
  ],
  [
    "dumbbell-row",
    "Single-arm dumbbell row",
    ["Back"],
    "Dumbbells",
    "Support one hand on a stable bench; keep your trunk steady and spine comfortable.",
    "Pull the weight toward your hip. Keep shoulders level. Lower slowly and repeat on the opposite side.",
    undefined,
    true,
  ],
  [
    "arnold-press",
    "Arnold press",
    ["Shoulders"],
    "Dumbbells",
    "Sit supported with light dumbbells near shoulder height, palms facing toward you.",
    "Rotate comfortably as you press overhead. Reverse the motion slowly. Use a neutral grip if rotation feels uncomfortable.",
  ],
  [
    "wrist-curl",
    "Wrist curl",
    ["Forearms"],
    "Dumbbells",
    "Rest forearms on your thighs or a bench with palms up and hands just over the edge.",
    "Curl your wrists gently through a comfortable range. Lower slowly. Use a light load without forceful stretching.",
  ],
  [
    "deadlift",
    "Conventional deadlift",
    ["Glutes", "Hamstrings", "Back"],
    "Barbell",
    "Set the bar over midfoot. Hinge and bend knees to grip it, keeping arms long and trunk braced.",
    "Build tension before lifting. Push the floor away with the bar close to your legs. Stand tall, then hinge and lower with control.",
  ],
  [
    "front-squat",
    "Front squat",
    ["Quadriceps", "Glutes"],
    "Barbell",
    "Use a comfortable front-rack position, rack safeties and a balanced stance.",
    "Brace and keep elbows comfortably high. Squat to a depth you can control. Stand while keeping the bar over midfoot.",
  ],
  [
    "hip-thrust",
    "Barbell hip thrust",
    ["Glutes"],
    "Barbell",
    "Support your upper back on a secured bench, pad the bar and plant feet firmly.",
    "Drive through your feet to raise your hips. Finish with ribs stacked and glutes engaged. Lower under control without overextending your back.",
  ],
  [
    "standing-calf-raise",
    "Standing calf raise",
    ["Calves"],
    "Machine",
    "Stand securely with the balls of your feet supported and a light load.",
    "Rise onto your toes. Pause briefly. Lower slowly through a comfortable range without bouncing.",
  ],
  [
    "pallof-press",
    "Pallof press",
    ["Core"],
    "Cable",
    "Stand side-on to a chest-height cable or band with feet stable and hands at your sternum.",
    "Press your hands forward while resisting rotation. Pause and return. Repeat facing the opposite direction.",
    undefined,
    true,
  ],
  [
    "concentration-curl",
    "Concentration curl",
    ["Biceps"],
    "Dumbbells",
    "Sit with your upper arm supported against the inside of your thigh.",
    "Curl without moving the upper arm. Lower with control. Repeat on both sides.",
    undefined,
    true,
  ],
  [
    "reverse-wrist-curl",
    "Reverse wrist curl",
    ["Forearms"],
    "Dumbbells",
    "Support your forearms with palms down and wrists over the edge of a bench.",
    "Lift your knuckles gently, then lower slowly. Keep the load light and movement comfortable.",
  ],
  [
    "cable-crossover",
    "Cable crossover",
    ["Chest"],
    "Cable",
    "Stand between cable pulleys in a stable stance with soft elbows.",
    "Bring hands together in front of your chest. Keep elbows softly bent. Return slowly without excessive shoulder extension.",
  ],
  [
    "box-jump",
    "Low box jump",
    ["Quadriceps", "Glutes"],
    "Box",
    "Choose a low, stable box and a clear area; perform only if experienced with landing mechanics.",
    "Dip slightly and jump onto the box. Land softly with control. Step down; stop before fatigue reduces landing quality.",
    "bodyweight",
  ],
  [
    "step-up",
    "Dumbbell step-up",
    ["Quadriceps", "Glutes"],
    "Dumbbells",
    "Face a low stable platform and place one whole foot on it.",
    "Drive through the raised foot to step up. Lower slowly without bouncing off the trailing leg. Repeat on both sides.",
    undefined,
    true,
  ],
  [
    "nordic-curl",
    "Assisted Nordic curl",
    ["Hamstrings"],
    "Band",
    "Kneel on padding with ankles securely supported and a band or hands available for assistance.",
    "Keep hips extended and lower slowly from your knees. Use assistance to return. Start with a small range.",
    "assisted",
  ],
  [
    "woodchopper",
    "Cable woodchopper",
    ["Core"],
    "Cable",
    "Stand side-on to a light cable with feet planted and knees soft.",
    "Move the handle diagonally with controlled trunk rotation. Pivot comfortably through the feet. Return slowly and switch sides.",
    undefined,
    true,
  ],
  [
    "push-up",
    "Push-up",
    ["Chest", "Triceps"],
    "Bodyweight",
    "Place hands on the floor or an elevated stable surface, with body in a long line.",
    "Lower your chest with elbows in a comfortable angle. Press away without sagging through your trunk.",
    "bodyweight",
  ],
  [
    "goblet-squat",
    "Goblet squat",
    ["Quadriceps", "Glutes"],
    "Dumbbells",
    "Hold one dumbbell close to your chest with feet in a comfortable stance.",
    "Squat with knees tracking comfortably over your feet. Keep your whole foot planted. Stand with control.",
  ],
  [
    "lat-pulldown",
    "Lat pulldown",
    ["Back"],
    "Cable",
    "Adjust thigh support, sit tall and hold the bar slightly wider than shoulders.",
    "Pull toward your upper chest without leaning far back. Return slowly with shoulder control.",
  ],
  [
    "assisted-pull-up",
    "Assisted pull-up",
    ["Back", "Biceps"],
    "Machine",
    "Set enough assistance to control the full movement and secure your knees or feet.",
    "Pull up without swinging and lower slowly. The recorded weight is assistance; a lower value means less support.",
    "assisted",
  ],
  [
    "weighted-pull-up",
    "Weighted pull-up",
    ["Back", "Biceps"],
    "Pull-up bar",
    "Secure a small added load only when bodyweight repetitions are controlled.",
    "Pull smoothly from a comfortable hang. Avoid swinging. Lower slowly. Record added weight only.",
    "weighted-bodyweight",
  ],
  [
    "walking",
    "Brisk treadmill walking",
    ["Cardio"],
    "Treadmill",
    "Start the treadmill at a low speed and use the safety clip.",
    "Walk with a relaxed stride and moderate effort. Adjust speed to remain comfortable. Slow down before stepping off.",
    "time",
  ],
  [
    "rowing",
    "Rowing machine",
    ["Cardio", "Back"],
    "Rower",
    "Adjust foot straps and begin with a light resistance.",
    "Drive with legs, then hips and arms. Return arms, hips, then legs. Keep the movement smooth.",
    "time",
  ],
  [
    "cycling",
    "Stationary bicycle",
    ["Cardio"],
    "Bicycle",
    "Adjust the seat for a slight knee bend at the bottom of the pedal stroke.",
    "Pedal smoothly at a moderate effort. Keep shoulders relaxed and breathe steadily.",
    "time",
  ],
  [
    "elliptical",
    "Elliptical trainer",
    ["Cardio"],
    "Elliptical",
    "Step on carefully with a low resistance selected.",
    "Move smoothly without leaning heavily on the handles. Adjust effort to your comfort.",
    "time",
  ],
  [
    "distance-walk",
    "Outdoor walk",
    ["Cardio"],
    "None",
    "Choose a level route and comfortable footwear.",
    "Walk at a comfortable pace. Record distance in meters and time in seconds.",
    "distance",
  ],
];
const mobility: [string, string, MuscleGroup[], string][] = [
  [
    "arm-circles",
    "Arm circles",
    ["Shoulders", "Mobility"],
    "Make slow comfortable circles with arms, gradually increasing the range; reverse direction.",
  ],
  [
    "wall-slides",
    "Wall slides",
    ["Shoulders", "Mobility"],
    "Slide your arms gently up a wall while keeping ribs relaxed; stop before discomfort.",
  ],
  [
    "scapular-push-up",
    "Scapular push-ups",
    ["Shoulders", "Core"],
    "With straight arms on a wall or floor, move shoulder blades together and apart without bending elbows.",
  ],
  [
    "thoracic-rotation",
    "Thoracic rotations",
    ["Back", "Mobility"],
    "From side-lying or all fours, rotate through the upper back without forcing your lower spine.",
  ],
  [
    "band-pull-apart",
    "Band pull-aparts",
    ["Shoulders", "Back"],
    "With a light band at chest height, gently pull hands apart while keeping neck relaxed.",
  ],
  [
    "scapular-pull-up",
    "Scapular pull-ups",
    ["Back", "Shoulders"],
    "From a supported hang, gently draw shoulders down without bending elbows; use foot support as needed.",
  ],
  [
    "wrist-rotation",
    "Wrist rotations",
    ["Forearms", "Mobility"],
    "Make slow wrist circles through a comfortable range in both directions.",
  ],
  [
    "leg-swing",
    "Leg swings",
    ["Glutes", "Mobility"],
    "Hold a stable support and swing one leg gently forward and back; repeat on both sides.",
  ],
  [
    "hip-90",
    "90/90 hip rotations",
    ["Glutes", "Mobility"],
    "Sit with knees bent in a comfortable 90/90 position; switch sides slowly using hands for support.",
  ],
  [
    "ankle-mobility",
    "Knee-to-wall ankle mobility",
    ["Calves", "Mobility"],
    "With heel down, move your knee gently toward a wall over your middle toes. Repeat both sides.",
  ],
  [
    "bodyweight-squat",
    "Bodyweight squats",
    ["Quadriceps", "Glutes"],
    "Squat to a comfortable depth with feet planted; use support if needed.",
  ],
  [
    "external-rotation",
    "Band external rotations",
    ["Shoulders", "Mobility"],
    "With elbows at your sides, rotate forearms outward against a light band without shrugging.",
  ],
  [
    "hip-hinge",
    "Hip hinges",
    ["Hamstrings", "Mobility"],
    "With soft knees, move your hips back while keeping your trunk steady, then stand.",
  ],
  [
    "glute-bridge",
    "Glute bridges",
    ["Glutes"],
    "Lie with knees bent and feet planted; lift your hips gently without arching your lower back.",
  ],
  [
    "adductor-rockback",
    "Adductor rockbacks",
    ["Glutes", "Mobility"],
    "On all fours, extend one leg to the side and gently rock hips backward through a comfortable range.",
  ],
  [
    "bird-dog",
    "Bird dogs",
    ["Core", "Balance"],
    "From all fours, extend the opposite arm and leg without rotating your trunk; switch sides slowly.",
  ],
  [
    "cat-cow",
    "Cat-cow",
    ["Back", "Mobility"],
    "On all fours, alternate gentle spinal rounding and extension in time with relaxed breathing.",
  ],
  [
    "greatest-stretch",
    "World’s greatest stretch",
    ["Glutes", "Mobility"],
    "From a supported lunge, gently rotate the upper body toward the front leg; switch sides without forcing range.",
  ],
  [
    "single-leg-balance",
    "Single-leg balance",
    ["Balance"],
    "Stand near a stable support and balance on one foot, keeping eyes open; switch sides.",
  ],
  [
    "doorway-stretch",
    "Doorway chest stretch",
    ["Chest", "Flexibility"],
    "Place your forearm on a doorway and step forward gently until you feel a mild chest stretch; repeat both sides.",
  ],
  [
    "triceps-stretch",
    "Overhead triceps stretch",
    ["Triceps", "Flexibility"],
    "Raise one arm, bend the elbow and gently support it with your other hand without pushing into pain.",
  ],
  [
    "shoulder-stretch",
    "Cross-body shoulder stretch",
    ["Shoulders", "Flexibility"],
    "Bring one arm across your chest and gently support it below the elbow; keep your shoulder relaxed.",
  ],
  [
    "lat-stretch",
    "Lat stretch",
    ["Back", "Flexibility"],
    "Place hands on a stable bench and gently sit hips back to stretch along your sides.",
  ],
  [
    "biceps-stretch",
    "Biceps stretch",
    ["Biceps", "Flexibility"],
    "With arm behind you and palm on a wall, turn away gently until a mild stretch is felt.",
  ],
  [
    "wrist-flexor-stretch",
    "Wrist flexor stretch",
    ["Forearms", "Flexibility"],
    "Extend one arm with palm up and gently guide the fingers back using the other hand.",
  ],
  [
    "wrist-extensor-stretch",
    "Wrist extensor stretch",
    ["Forearms", "Flexibility"],
    "Extend one arm with palm down and gently guide fingers downward; do not force the range.",
  ],
  [
    "quad-stretch",
    "Quad stretch",
    ["Quadriceps", "Flexibility"],
    "Use support while standing; bring heel gently toward your buttock without arching your lower back.",
  ],
  [
    "hamstring-stretch",
    "Hamstring stretch",
    ["Hamstrings", "Flexibility"],
    "Place one heel on a low support and hinge gently with a soft knee until a mild stretch is felt.",
  ],
  [
    "calf-stretch",
    "Calf stretch",
    ["Calves", "Flexibility"],
    "With hands against a wall, step one foot back and keep its heel down; lean forward gently.",
  ],
  [
    "hip-flexor-stretch",
    "Hip flexor stretch",
    ["Glutes", "Flexibility"],
    "In a padded half-kneel, gently tuck your pelvis and move forward slightly without arching your back.",
  ],
  [
    "couch-stretch",
    "Couch stretch",
    ["Quadriceps", "Flexibility"],
    "Use a padded half-kneel near a wall and a comfortable knee bend; stay upright without forcing depth.",
  ],
  [
    "figure-four",
    "Figure-four stretch",
    ["Glutes", "Flexibility"],
    "Lie on your back, cross an ankle over the opposite thigh and gently bring the legs toward you.",
  ],
  [
    "childs-pose",
    "Child’s pose",
    ["Back", "Flexibility"],
    "From kneeling, sit hips toward heels and reach forward comfortably; use cushions as needed.",
  ],
  [
    "breathing",
    "Diaphragmatic breathing",
    ["Pelvic floor"],
    "Rest comfortably. Inhale gently into the sides and back of your lower ribs. Exhale without straining; allow the pelvic floor to soften.",
  ],
  [
    "gentle-contraction",
    "Gentle pelvic floor contraction",
    ["Pelvic floor"],
    "Gently lift and close around the pelvic openings while breathing normally, then release fully. Avoid squeezing glutes or holding your breath.",
  ],
  [
    "pelvic-relaxation",
    "Pelvic floor relaxation",
    ["Pelvic floor"],
    "Rest supported and breathe easily. Allow your abdomen and pelvic floor to soften without bearing down.",
  ],
];
const secondary = (muscles: MuscleGroup[]): MuscleGroup[] =>
  muscles.includes("Chest")
    ? (["Triceps", "Shoulders"].filter(
        (x) => !muscles.includes(x as MuscleGroup),
      ) as MuscleGroup[])
    : muscles.includes("Back")
      ? ["Biceps", "Core"]
      : muscles.includes("Quadriceps")
        ? ["Core", "Calves"]
        : muscles.includes("Glutes")
          ? ["Core"]
          : [];
export const exercises: Exercise[] = [
  ...entries.map(
    ([
      id,
      name,
      primaryMuscles,
      equipment,
      startingPosition,
      technique,
      measurement,
      unilateral,
    ]) => ({
      id,
      name,
      primaryMuscles,
      equipment,
      startingPosition,
      technique: technique ?? "",
      measurement: measurement ?? ("weight-reps" as MeasurementType),
      unilateral: unilateral ?? false,
    }),
  ),
  ...mobility.map(([id, name, primaryMuscles, technique]) => ({
    id,
    name,
    primaryMuscles,
    equipment:
      id.includes("band") || id === "external-rotation" ? "Band" : "Bodyweight",
    startingPosition:
      "Choose a stable, comfortable position and enough space to move.",
    technique,
    measurement: "time" as MeasurementType,
    unilateral: false,
  })),
].map((e) => {
  const category: Exercise["category"] = e.primaryMuscles.includes(
    "Pelvic floor",
  )
    ? "Pelvic floor"
    : e.primaryMuscles.includes("Cardio")
      ? "Cardio"
      : e.primaryMuscles.includes("Flexibility")
        ? "Flexibility"
        : e.primaryMuscles.includes("Mobility")
          ? "Mobility"
          : e.primaryMuscles.includes("Balance")
            ? "Balance"
            : "Strength";
  return {
    ...e,
    createdAt,
    updatedAt: createdAt,
    description: `${e.name} for ${e.primaryMuscles
      .filter((m) => !["Mobility", "Flexibility"].includes(m))
      .join(", ")
      .toLowerCase()}. Move with control and adapt the range to your ability.`,
    secondaryMuscles: secondary(e.primaryMuscles),
    difficulty: [
      "deadlift",
      "back-squat",
      "front-squat",
      "bench-press",
      "overhead-press",
      "nordic-curl",
      "box-jump",
      "weighted-pull-up",
    ].includes(e.id)
      ? "Intermediate"
      : "Beginner",
    category,
    animationId: `animation-${e.id}`,
    instructions: e.technique.split(". ").filter(Boolean),
    breathing:
      category === "Strength"
        ? "Breathe steadily; brace your trunk for loaded repetitions. Avoid prolonged breath holding, especially if advised against it by a clinician."
        : "Breathe easily throughout. Keep your jaw, shoulders and abdomen relaxed.",
    mistakes:
      category === "Strength"
        ? [
            "Using momentum or a load you cannot control.",
            "Pushing through pain or losing a stable position.",
          ]
        : [
            "Forcing range or holding your breath.",
            "Continuing when symptoms increase.",
          ],
    safety:
      e.id === "bench-press"
        ? "Use rack safety arms or a capable spotter for challenging sets. Keep feet planted and shoulder blades supported. Stop if you feel pain."
        : category === "Pelvic floor"
          ? "Strengthening is not suitable for everyone, especially with pelvic pain or excessive tension. Choose relaxation only and seek professional assessment for persistent symptoms."
          : "Choose a manageable effort and a comfortable range. Stop for pain, dizziness or unusual symptoms; seek qualified guidance when needed.",
    alternatives: [],
    rest: category === "Strength" ? 90 : 30,
    repRange: e.measurement === "time" ? "20–45 seconds" : "8–12",
  } satisfies Exercise;
});
const alternatives: Record<string, string[]> = {
  "bench-press": ["push-up", "incline-press"],
  "pull-up": ["lat-pulldown", "assisted-pull-up", "weighted-pull-up"],
  "back-squat": ["goblet-squat", "leg-press"],
  deadlift: ["romanian-deadlift", "hip-thrust"],
  "barbell-row": ["dumbbell-row", "lat-pulldown"],
  "overhead-press": ["arnold-press"],
  "chin-up": ["assisted-pull-up", "lat-pulldown"],
};
exercises.forEach((e) => {
  e.alternatives =
    alternatives[e.id] ??
    exercises
      .filter(
        (a) =>
          a.id !== e.id &&
          a.category === e.category &&
          a.primaryMuscles.some((m) => e.primaryMuscles.includes(m)),
      )
      .slice(0, 3)
      .map((a) => a.id);
});
export const animations: ExerciseAnimation[] = exercises.map((e) => ({
  id: e.animationId,
  exerciseId: e.id,
  createdAt,
  updatedAt: createdAt,
  provider: "unavailable",
  poster: "/posters/exercise-placeholder.svg",
  license:
    "No demonstration licensed. Original FitTrack placeholder graphic only.",
  offlineAllowed: false,
}));

import { ExerciseGuide } from "@/types/exerciseGuide";
import { guidesPt } from "@/data/exerciseGuidesPt";
import { getLanguage } from "@/i18n";

// Passo a passo por nome de exercício (o mesmo nome salvo no treino)
const guides: Record<string, ExerciseGuide> = {
  // Chest
  "Bench Press": {
    setup: [
      "Lie on the bench with your eyes right under the bar.",
      "Grip the bar a little wider than shoulder width.",
      "Pull your shoulder blades back and down, feet flat on the floor.",
    ],
    movement: [
      "Unrack the bar and hold it over your shoulders with arms straight.",
      "Lower it with control to the middle of your chest.",
      "Press back up until your arms are straight, without bouncing.",
    ],
    mistakes: [
      "Flaring the elbows straight out to the sides. Keep them around 45°.",
      "Lifting your hips off the bench to push more weight.",
      "Bouncing the bar off your chest.",
    ],
  },
  "Incline Bench Press": {
    setup: [
      "Set the bench to about 30°; steeper turns it into a shoulder press.",
      "Grip the bar a little wider than shoulder width.",
      "Squeeze your shoulder blades together and plant your feet.",
    ],
    movement: [
      "Unrack and hold the bar over your upper chest.",
      "Lower it with control to just below your collarbones.",
      "Press up and slightly back until your arms are straight.",
    ],
    mistakes: [
      "Setting the bench too steep, so the shoulders do most of the work.",
      "Letting the bar drift down toward your belly.",
      "Losing the arch and rolling the shoulders forward at the top.",
    ],
  },
  "Dumbbell Bench Press": {
    setup: [
      "Sit with the dumbbells on your thighs, then lie back and bring them up with your knees.",
      "Hold them over your chest, palms facing your feet.",
      "Pull your shoulder blades back and keep your feet flat.",
    ],
    movement: [
      "Lower the dumbbells to the sides of your chest, elbows around 45°.",
      "Go down until you feel a stretch in your chest.",
      "Press up and slightly in until your arms are straight.",
    ],
    mistakes: [
      "Dropping too deep and straining the front of the shoulders.",
      "Banging the dumbbells together at the top.",
      "Letting the elbows flare straight out.",
    ],
  },
  "Incline Dumbbell Press": {
    setup: [
      "Set the bench to about 30° and sit with the dumbbells on your thighs.",
      "Lie back and bring them over your upper chest.",
      "Keep your shoulder blades pinched and feet planted.",
    ],
    movement: [
      "Lower the dumbbells to the sides of your upper chest.",
      "Pause lightly at the stretch.",
      "Press up until your arms are straight above your shoulders.",
    ],
    mistakes: [
      "Using a bench angle that is too steep.",
      "Shrugging your shoulders up toward your ears.",
      "Cutting the range short at the bottom.",
    ],
  },
  "Machine Chest Press": {
    setup: [
      "Adjust the seat so the handles line up with the middle of your chest.",
      "Sit with your back flat against the pad.",
      "Grip the handles with your wrists straight.",
    ],
    movement: [
      "Press the handles forward until your arms are almost straight.",
      "Bring them back slowly until you feel a stretch in your chest.",
      "Keep your shoulder blades against the pad the whole time.",
    ],
    mistakes: [
      "Seat too low or too high, which moves the work to the shoulders.",
      "Locking the elbows hard at the end.",
      "Letting the weight stack slam between reps.",
    ],
  },
  "Chest Fly": {
    setup: [
      "Lie on a flat bench with a dumbbell in each hand over your chest.",
      "Turn your palms to face each other.",
      "Keep a slight bend in your elbows and lock it there.",
    ],
    movement: [
      "Open your arms out wide in an arc until you feel a chest stretch.",
      "Stop when your elbows reach about bench level.",
      "Bring the dumbbells back up in the same arc, squeezing your chest.",
    ],
    mistakes: [
      "Bending the elbows more as you go down, turning it into a press.",
      "Going too heavy and overstretching the shoulders.",
      "Lowering too fast.",
    ],
  },
  "Pec Deck": {
    setup: [
      "Adjust the seat so the handles are at chest height.",
      "Sit with your back flat against the pad.",
      "Hold the handles with a slight bend in your elbows.",
    ],
    movement: [
      "Bring the handles together in front of your chest.",
      "Squeeze your chest for a second.",
      "Open back slowly until you feel a stretch.",
    ],
    mistakes: [
      "Pushing with your hands instead of hugging with your arms.",
      "Letting your shoulders roll forward off the pad.",
      "Letting the weight pull you back too far.",
    ],
  },
  "Cable Crossover": {
    setup: [
      "Set both pulleys high and hold a handle in each hand.",
      "Step forward into a split stance and lean slightly forward.",
      "Keep a slight bend in your elbows.",
    ],
    movement: [
      "Bring your hands down and together in front of your hips.",
      "Squeeze your chest at the bottom.",
      "Let your arms open back out slowly until you feel a stretch.",
    ],
    mistakes: [
      "Using body lean and momentum to move the weight.",
      "Bending the elbows and turning it into a press.",
      "Letting the cables yank your arms back.",
    ],
  },
  "Push Up": {
    setup: [
      "Place your hands a little wider than your shoulders.",
      "Straighten your legs and keep your body in one line.",
      "Brace your abs and squeeze your glutes.",
    ],
    movement: [
      "Lower your chest toward the floor, elbows around 45°.",
      "Go down until your chest is just above the floor.",
      "Push back up until your arms are straight.",
    ],
    mistakes: [
      "Letting your hips sag or pike up.",
      "Flaring the elbows straight out.",
      "Doing half reps.",
    ],
  },
  "Chest Dip": {
    setup: [
      "Grip the bars and press up until your arms are straight.",
      "Lean your torso forward a little.",
      "Bend your knees and cross your ankles if needed.",
    ],
    movement: [
      "Lower yourself until your shoulders are just below your elbows.",
      "Keep the forward lean on the way down.",
      "Press back up to straight arms.",
    ],
    mistakes: [
      "Going too deep and straining the front of the shoulders.",
      "Shrugging the shoulders up toward the ears.",
      "Swinging to get out of the bottom.",
    ],
  },

  // Back
  "Lat Pulldown": {
    setup: [
      "Adjust the thigh pad so your legs are locked in.",
      "Grip the bar a little wider than shoulder width.",
      "Sit tall with a slight lean back.",
    ],
    movement: [
      "Pull your elbows down and toward your ribs.",
      "Bring the bar to your upper chest.",
      "Let it go back up slowly until your arms are straight.",
    ],
    mistakes: [
      "Leaning far back and turning it into a row.",
      "Pulling the bar behind your neck.",
      "Using your body to swing the weight down.",
    ],
  },
  "Pull Up": {
    setup: [
      "Grip the bar a little wider than shoulder width, palms facing away.",
      "Hang with your arms straight and your core tight.",
      "Pull your shoulders down away from your ears before you start.",
    ],
    movement: [
      "Pull your elbows down toward your ribs.",
      "Go up until your chin is over the bar.",
      "Lower yourself with control to a full hang.",
    ],
    mistakes: [
      "Kipping or swinging your legs for momentum.",
      "Stopping short of a full hang at the bottom.",
      "Reaching with the chin instead of pulling the chest up.",
    ],
  },
  "Chin Up": {
    setup: [
      "Grip the bar at shoulder width, palms facing you.",
      "Hang with your arms straight and your core tight.",
      "Pull your shoulders down before you start.",
    ],
    movement: [
      "Pull your chest up toward the bar.",
      "Go up until your chin is over the bar.",
      "Lower yourself slowly to a full hang.",
    ],
    mistakes: [
      "Swinging or kicking to get up.",
      "Half reps without a full hang.",
      "Letting the shoulders roll forward at the top.",
    ],
  },
  "Seated Cable Row": {
    setup: [
      "Sit with your feet on the platform and knees slightly bent.",
      "Grab the handle and sit tall with a straight back.",
      "Start with your arms straight and shoulders relaxed forward.",
    ],
    movement: [
      "Pull the handle to your lower ribs, elbows close to your body.",
      "Squeeze your shoulder blades together at the end.",
      "Let your arms go forward slowly until they are straight.",
    ],
    mistakes: [
      "Rocking your torso back and forth to move the weight.",
      "Rounding your lower back.",
      "Shrugging your shoulders up as you pull.",
    ],
  },
  "Barbell Row": {
    setup: [
      "Stand with feet hip-width, grip the bar just outside your legs.",
      "Hinge at the hips until your torso is about 45° or lower.",
      "Keep your back flat and knees slightly bent.",
    ],
    movement: [
      "Pull the bar to your lower chest or upper belly.",
      "Squeeze your shoulder blades together at the top.",
      "Lower it with control until your arms are straight.",
    ],
    mistakes: [
      "Standing up more with every rep.",
      "Rounding your back.",
      "Jerking the weight up with your hips.",
    ],
  },
  "Dumbbell Row": {
    setup: [
      "Put one knee and the same hand on a bench.",
      "Hold the dumbbell in the other hand with your arm straight.",
      "Keep your back flat and parallel to the floor.",
    ],
    movement: [
      "Pull the dumbbell toward your hip, elbow close to your body.",
      "Squeeze your back at the top.",
      "Lower it slowly until your arm is straight.",
    ],
    mistakes: [
      "Twisting your torso to lift the weight.",
      "Pulling toward your shoulder instead of your hip.",
      "Letting the dumbbell drop fast.",
    ],
  },
  "T-Bar Row": {
    setup: [
      "Straddle the bar and grab the handle.",
      "Hinge at the hips with a flat back and bent knees.",
      "Let the weight hang with your arms straight.",
    ],
    movement: [
      "Pull the handle toward your chest.",
      "Squeeze your shoulder blades at the top.",
      "Lower with control until your arms are straight.",
    ],
    mistakes: [
      "Standing up as you pull.",
      "Rounding your lower back.",
      "Using too much weight and cutting the range short.",
    ],
  },
  Deadlift: {
    setup: [
      "Stand with the bar over the middle of your feet, feet hip-width.",
      "Hinge down and grip the bar just outside your legs.",
      "Flatten your back, chest up, and pull the slack out of the bar.",
    ],
    movement: [
      "Push the floor away with your legs, keeping the bar against your legs.",
      "Stand up tall by driving your hips forward.",
      "Lower it by pushing your hips back, then bending your knees.",
    ],
    mistakes: [
      "Rounding your lower back.",
      "Letting the bar drift away from your body.",
      "Leaning back at the top.",
    ],
  },
  "Back Extension": {
    setup: [
      "Set the pad just below your hips so you can bend freely.",
      "Hook your feet under the ankle pads.",
      "Cross your arms on your chest.",
    ],
    movement: [
      "Bend forward at the hips with a flat back.",
      "Come back up until your body is in a straight line.",
      "Squeeze your glutes at the top.",
    ],
    mistakes: [
      "Arching past straight at the top.",
      "Rounding your back on the way down.",
      "Swinging up fast.",
    ],
  },
  "Dumbbell Shrug": {
    setup: [
      "Stand tall with a dumbbell in each hand at your sides.",
      "Keep your arms straight and relaxed.",
      "Look straight ahead.",
    ],
    movement: [
      "Lift your shoulders straight up toward your ears.",
      "Hold the top for a second.",
      "Lower them slowly all the way down.",
    ],
    mistakes: [
      "Rolling your shoulders in circles.",
      "Bending your elbows to help.",
      "Bouncing through short reps.",
    ],
  },
  "Barbell Shrug": {
    setup: [
      "Hold the bar in front of your thighs, hands at shoulder width.",
      "Stand tall with your arms straight.",
      "Keep your chin level.",
    ],
    movement: [
      "Lift your shoulders straight up toward your ears.",
      "Hold the top for a second.",
      "Lower them slowly all the way down.",
    ],
    mistakes: [
      "Rolling your shoulders.",
      "Using your legs to bounce the bar.",
      "Tilting your head forward.",
    ],
  },

  // Shoulders
  "Overhead Press": {
    setup: [
      "Hold the bar at your collarbones, hands just outside shoulder width.",
      "Stand with feet hip-width and squeeze your glutes.",
      "Keep your elbows slightly in front of the bar.",
    ],
    movement: [
      "Press the bar straight up, moving your head back out of the way.",
      "Lock out overhead with the bar over the middle of your feet.",
      "Lower it back to your collarbones with control.",
    ],
    mistakes: [
      "Leaning back and turning it into an incline press.",
      "Pressing the bar forward instead of straight up.",
      "Using your legs to push it up.",
    ],
  },
  "Machine Shoulder Press": {
    setup: [
      "Adjust the seat so the handles are around shoulder height.",
      "Sit with your back flat against the pad.",
      "Grip the handles with your wrists straight.",
    ],
    movement: [
      "Press the handles up until your arms are almost straight.",
      "Lower them slowly back to shoulder height.",
      "Keep your back against the pad the whole time.",
    ],
    mistakes: [
      "Arching your lower back off the pad.",
      "Cutting the range short at the bottom.",
      "Locking the elbows hard at the top.",
    ],
  },
  "Dumbbell Shoulder Press": {
    setup: [
      "Sit on a bench with back support, dumbbells at shoulder height.",
      "Palms face forward, elbows slightly in front of your body.",
      "Keep your back against the pad.",
    ],
    movement: [
      "Press the dumbbells up until your arms are straight.",
      "Bring them slightly together at the top without touching.",
      "Lower them slowly back to shoulder height.",
    ],
    mistakes: [
      "Arching your back to push more weight.",
      "Lowering only halfway.",
      "Letting the elbows drift behind your body.",
    ],
  },
  "Lateral Raise": {
    setup: [
      "Stand with a dumbbell in each hand at your sides.",
      "Lean forward very slightly.",
      "Keep a soft bend in your elbows.",
    ],
    movement: [
      "Raise your arms out to the sides, leading with your elbows.",
      "Stop at shoulder height.",
      "Lower slowly, don't let them drop.",
    ],
    mistakes: [
      "Swinging the weights up with your body.",
      "Shrugging your shoulders toward your ears.",
      "Going too heavy, so the traps take over.",
    ],
  },
  "Cable Lateral Raise": {
    setup: [
      "Set the pulley at the lowest point.",
      "Stand sideways and grab the handle with the far hand.",
      "Let the cable cross in front of your body, soft bend in the elbow.",
    ],
    movement: [
      "Raise your arm out to the side, leading with your elbow.",
      "Stop at shoulder height.",
      "Lower slowly back down across your body.",
    ],
    mistakes: [
      "Leaning away to swing the weight up.",
      "Shrugging your shoulder up.",
      "Bending the elbow more as you lift.",
    ],
  },
  "Face Pull": {
    setup: [
      "Set a rope on the pulley at about face height.",
      "Grab the rope with palms facing each other or down.",
      "Step back until your arms are straight.",
    ],
    movement: [
      "Pull the rope toward your face, splitting the ends apart.",
      "Finish with your hands beside your ears and elbows high.",
      "Let it go back slowly until your arms are straight.",
    ],
    mistakes: [
      "Pulling to your chest with low elbows.",
      "Leaning back to move more weight.",
      "Using a weight too heavy to control.",
    ],
  },
  "Reverse Fly": {
    setup: [
      "Hinge forward until your torso is almost parallel to the floor.",
      "Let the dumbbells hang under your chest, palms facing each other.",
      "Keep a soft bend in your elbows.",
    ],
    movement: [
      "Raise your arms out to the sides.",
      "Squeeze the back of your shoulders at the top.",
      "Lower slowly.",
    ],
    mistakes: [
      "Standing up as you lift.",
      "Squeezing the shoulder blades hard, so the back takes over.",
      "Swinging heavy weights.",
    ],
  },
  "Reverse Pec Deck": {
    setup: [
      "Sit facing the pad with your chest against it.",
      "Set the handles so your arms are straight out in front.",
      "Grab the handles with a slight bend in your elbows.",
    ],
    movement: [
      "Open your arms out to the sides in a wide arc.",
      "Stop when your arms line up with your body.",
      "Bring them back slowly.",
    ],
    mistakes: [
      "Pulling with your hands instead of your elbows.",
      "Leaning back off the pad.",
      "Letting the weight snap forward.",
    ],
  },

  // Arms
  "Barbell Curl": {
    setup: [
      "Stand tall holding the bar at shoulder width, palms up.",
      "Keep your elbows at your sides.",
      "Brace your core.",
    ],
    movement: [
      "Curl the bar up toward your shoulders.",
      "Squeeze your biceps at the top.",
      "Lower slowly until your arms are straight.",
    ],
    mistakes: [
      "Swinging your body to lift the bar.",
      "Moving your elbows forward.",
      "Stopping before your arms are straight.",
    ],
  },
  "Dumbbell Curl": {
    setup: [
      "Stand with a dumbbell in each hand, palms facing forward.",
      "Keep your elbows at your sides.",
      "Stand tall with your core braced.",
    ],
    movement: [
      "Curl the dumbbells up toward your shoulders.",
      "Squeeze at the top.",
      "Lower slowly until your arms are straight.",
    ],
    mistakes: [
      "Swinging the weights up.",
      "Letting your elbows drift forward.",
      "Rushing the way down.",
    ],
  },
  "Incline Dumbbell Curl": {
    setup: [
      "Set the bench to about 45–60° and sit back.",
      "Let your arms hang straight down behind your body.",
      "Palms face forward.",
    ],
    movement: [
      "Curl the dumbbells up without moving your elbows forward.",
      "Squeeze at the top.",
      "Lower slowly to a full stretch.",
    ],
    mistakes: [
      "Bringing your elbows forward to finish the rep.",
      "Lifting your head and shoulders off the bench.",
      "Going too heavy for the stretched position.",
    ],
  },
  "Hammer Curl": {
    setup: [
      "Stand with a dumbbell in each hand, palms facing your body.",
      "Keep your elbows at your sides.",
      "Brace your core.",
    ],
    movement: [
      "Curl the dumbbells up keeping your palms facing in.",
      "Stop when your forearms are near vertical.",
      "Lower slowly.",
    ],
    mistakes: [
      "Swinging the weights.",
      "Turning your wrists as you curl.",
      "Moving your elbows forward.",
    ],
  },
  "Preacher Curl": {
    setup: [
      "Sit so your armpits sit on top of the pad.",
      "Rest the back of your arms flat on the pad.",
      "Hold the bar or dumbbells with palms up.",
    ],
    movement: [
      "Curl the weight up until your forearms are near vertical.",
      "Squeeze your biceps.",
      "Lower slowly until your arms are almost straight.",
    ],
    mistakes: [
      "Dropping fast into the bottom, which stresses the elbow.",
      "Lifting your elbows off the pad.",
      "Going too heavy to control the bottom.",
    ],
  },
  "Cable Curl": {
    setup: [
      "Set the pulley at the lowest point with a straight bar.",
      "Stand close with your palms up.",
      "Keep your elbows at your sides.",
    ],
    movement: [
      "Curl the bar up toward your shoulders.",
      "Squeeze at the top.",
      "Lower slowly until your arms are straight.",
    ],
    mistakes: [
      "Leaning back to move the weight.",
      "Letting the elbows drift forward.",
      "Letting the stack yank your arms down.",
    ],
  },
  "Tricep Pushdown": {
    setup: [
      "Set the pulley high with a straight or V bar.",
      "Stand close and grip the bar with palms down.",
      "Tuck your elbows at your sides.",
    ],
    movement: [
      "Push the bar down until your arms are straight.",
      "Squeeze your triceps at the bottom.",
      "Let it come up slowly until your forearms are just above parallel.",
    ],
    mistakes: [
      "Letting your elbows move forward and back.",
      "Leaning over the bar to push with your body.",
      "Letting the bar fly up too high.",
    ],
  },
  "Rope Pushdown": {
    setup: [
      "Set the pulley high with a rope.",
      "Hold the rope ends with palms facing each other.",
      "Tuck your elbows at your sides.",
    ],
    movement: [
      "Push the rope down and spread the ends apart at the bottom.",
      "Squeeze your triceps.",
      "Let it come back up slowly.",
    ],
    mistakes: [
      "Moving your elbows.",
      "Leaning over the rope.",
      "Stopping before your arms are straight.",
    ],
  },
  "Overhead Tricep Extension": {
    setup: [
      "Hold one dumbbell with both hands above your head.",
      "Sit or stand tall with your core braced.",
      "Point your elbows forward, not out.",
    ],
    movement: [
      "Lower the dumbbell behind your head by bending your elbows.",
      "Go down until you feel a stretch in your triceps.",
      "Straighten your arms back up.",
    ],
    mistakes: [
      "Letting your elbows flare out wide.",
      "Arching your lower back.",
      "Cutting the stretch short.",
    ],
  },
  "Skull Crusher": {
    setup: [
      "Lie on a flat bench holding an EZ bar over your chest.",
      "Grip it about shoulder width, palms up toward your feet.",
      "Tilt your arms slightly back toward your head.",
    ],
    movement: [
      "Bend your elbows to lower the bar toward your forehead or just behind it.",
      "Keep your upper arms still.",
      "Straighten your arms back up.",
    ],
    mistakes: [
      "Letting your elbows flare out.",
      "Moving your upper arms, turning it into a pullover.",
      "Dropping the bar fast toward your head.",
    ],
  },
  "Close-Grip Bench Press": {
    setup: [
      "Lie on the bench and grip the bar at shoulder width.",
      "Pull your shoulder blades back.",
      "Keep your feet flat.",
    ],
    movement: [
      "Lower the bar to your lower chest with elbows close to your body.",
      "Touch lightly without bouncing.",
      "Press up until your arms are straight.",
    ],
    mistakes: [
      "Gripping too narrow, which strains the wrists.",
      "Flaring your elbows.",
      "Bouncing the bar off your chest.",
    ],
  },
  "Tricep Dip": {
    setup: [
      "Grip the bars and press up until your arms are straight.",
      "Keep your torso upright.",
      "Keep your elbows pointing back.",
    ],
    movement: [
      "Lower yourself until your elbows reach about 90°.",
      "Keep your body upright on the way down.",
      "Press back up to straight arms.",
    ],
    mistakes: [
      "Going too deep and straining the shoulders.",
      "Flaring the elbows out.",
      "Swinging your legs.",
    ],
  },

  // Legs
  "Barbell Squat": {
    setup: [
      "Set the bar on your upper back, not your neck.",
      "Stand with feet about shoulder width, toes slightly out.",
      "Brace your core and take a deep breath.",
    ],
    movement: [
      "Sit down and back, pushing your knees out over your toes.",
      "Go down until your thighs are at least parallel to the floor.",
      "Drive back up through your whole foot.",
    ],
    mistakes: [
      "Letting your knees cave in.",
      "Lifting your heels off the floor.",
      "Rounding your lower back at the bottom.",
    ],
  },
  "Front Squat": {
    setup: [
      "Rest the bar on the front of your shoulders, elbows high.",
      "Stand with feet about shoulder width.",
      "Brace your core.",
    ],
    movement: [
      "Squat straight down keeping your chest and elbows up.",
      "Go as deep as you can with an upright torso.",
      "Drive back up through your whole foot.",
    ],
    mistakes: [
      "Letting the elbows drop, so the bar rolls forward.",
      "Leaning forward.",
      "Letting your knees cave in.",
    ],
  },
  "Goblet Squat": {
    setup: [
      "Hold a dumbbell or kettlebell against your chest.",
      "Stand with feet a bit wider than shoulders, toes slightly out.",
      "Keep your chest up.",
    ],
    movement: [
      "Squat down between your knees.",
      "Go as deep as you can with a flat back.",
      "Stand back up through your whole foot.",
    ],
    mistakes: [
      "Letting the weight pull you forward.",
      "Knees caving in.",
      "Heels lifting.",
    ],
  },
  "Hack Squat": {
    setup: [
      "Stand with your back flat against the pad and shoulders under the pads.",
      "Place your feet shoulder width in the middle of the platform.",
      "Release the safety handles.",
    ],
    movement: [
      "Bend your knees and lower yourself with control.",
      "Go down until your thighs are at least parallel.",
      "Push back up without locking your knees hard.",
    ],
    mistakes: [
      "Heels lifting off the platform.",
      "Lower back coming off the pad.",
      "Knees caving in.",
    ],
  },
  "Leg Press": {
    setup: [
      "Sit with your back and hips flat against the pad.",
      "Place your feet shoulder width in the middle of the platform.",
      "Release the safety handles.",
    ],
    movement: [
      "Lower the platform by bending your knees toward your chest.",
      "Stop before your lower back starts to round off the pad.",
      "Push back up without locking your knees.",
    ],
    mistakes: [
      "Locking your knees hard at the top.",
      "Letting your hips lift and your lower back round.",
      "Doing short reps with too much weight.",
    ],
  },
  "Leg Extension": {
    setup: [
      "Adjust the back pad so your knees line up with the machine's pivot.",
      "Set the ankle pad just above your feet.",
      "Hold the side handles.",
    ],
    movement: [
      "Straighten your legs until your knees are almost locked.",
      "Squeeze your quads for a second.",
      "Lower slowly.",
    ],
    mistakes: [
      "Kicking the weight up with momentum.",
      "Lifting your hips off the seat.",
      "Dropping the weight fast.",
    ],
  },
  "Walking Lunge": {
    setup: [
      "Stand tall with dumbbells at your sides or no weight.",
      "Brace your core.",
      "Look straight ahead.",
    ],
    movement: [
      "Take a long step forward and lower your back knee toward the floor.",
      "Keep your front knee over your foot.",
      "Push through the front foot and step into the next lunge.",
    ],
    mistakes: [
      "Taking steps that are too short.",
      "Letting the front knee cave in.",
      "Leaning far forward.",
    ],
  },
  "Bulgarian Split Squat": {
    setup: [
      "Stand in front of a bench and put the top of one foot on it behind you.",
      "Hop the front foot forward so you can drop straight down.",
      "Hold dumbbells at your sides if you use weight.",
    ],
    movement: [
      "Lower your back knee toward the floor.",
      "Keep most of your weight on the front foot.",
      "Push back up through the front heel.",
    ],
    mistakes: [
      "Front foot too close, so the knee shoots far forward.",
      "Pushing off the back foot.",
      "Letting the front knee cave in.",
    ],
  },
  "Romanian Deadlift": {
    setup: [
      "Stand holding the bar at your thighs, feet hip-width.",
      "Unlock your knees slightly and keep them there.",
      "Pull your shoulders back and brace your core.",
    ],
    movement: [
      "Push your hips back and slide the bar down your legs.",
      "Go down until you feel a strong hamstring stretch, back flat.",
      "Drive your hips forward to stand up.",
    ],
    mistakes: [
      "Rounding your back to reach lower.",
      "Bending the knees more, turning it into a squat.",
      "Letting the bar drift away from your legs.",
    ],
  },
  "Leg Curl": {
    setup: [
      "Lie face down with the pad just above your heels.",
      "Line up your knees with the machine's pivot.",
      "Hold the handles and keep your hips on the bench.",
    ],
    movement: [
      "Curl your heels toward your glutes.",
      "Squeeze at the top.",
      "Lower slowly until your legs are almost straight.",
    ],
    mistakes: [
      "Lifting your hips off the bench.",
      "Swinging the weight up.",
      "Dropping it fast on the way down.",
    ],
  },
  "Seated Leg Curl": {
    setup: [
      "Adjust the back pad so your knees line up with the pivot.",
      "Put the lower pad just above your heels and lock the thigh pad down.",
      "Hold the handles.",
    ],
    movement: [
      "Pull your heels down and back under the seat.",
      "Squeeze at the bottom.",
      "Let your legs come back up slowly.",
    ],
    mistakes: [
      "Thigh pad too loose, so you slide around.",
      "Leaning back to help.",
      "Letting the weight snap back up.",
    ],
  },
  "Nordic Curl": {
    setup: [
      "Kneel on a pad with your ankles held down by a partner or a bar.",
      "Keep your body straight from knees to head.",
      "Put your hands in front of your chest to catch yourself.",
    ],
    movement: [
      "Lean forward as slowly as you can, keeping your hips straight.",
      "Catch yourself with your hands when you can't hold it.",
      "Push off lightly and pull yourself back up with your hamstrings.",
    ],
    mistakes: [
      "Bending at the hips to make it easier.",
      "Dropping fast instead of fighting the way down.",
      "Doing too many reps too soon; your hamstrings will be very sore.",
    ],
  },
  "Hip Thrust": {
    setup: [
      "Sit with your upper back against a bench, bar over your hips.",
      "Use a pad on the bar and feet flat, hip-width apart.",
      "Tuck your chin slightly.",
    ],
    movement: [
      "Drive through your heels and lift your hips.",
      "Stop when your body is flat from shoulders to knees.",
      "Squeeze your glutes, then lower with control.",
    ],
    mistakes: [
      "Arching your lower back at the top.",
      "Feet too far away, so the hamstrings take over.",
      "Stopping short of full hip extension.",
    ],
  },
  "Hip Abduction": {
    setup: [
      "Sit in the machine with the pads on the outside of your knees.",
      "Sit tall and hold the handles.",
      "Start with your knees together.",
    ],
    movement: [
      "Push your knees out as far as you can.",
      "Hold for a second.",
      "Bring them back slowly.",
    ],
    mistakes: [
      "Letting the weight slam back together.",
      "Using short, bouncing reps.",
      "Rocking your body.",
    ],
  },
  "Hip Adduction": {
    setup: [
      "Sit in the machine with the pads on the inside of your knees.",
      "Set a range that gives a stretch without pain.",
      "Sit tall and hold the handles.",
    ],
    movement: [
      "Squeeze your knees together.",
      "Hold for a second.",
      "Open back slowly to the stretch.",
    ],
    mistakes: [
      "Starting with too wide a range.",
      "Letting the pads snap open.",
      "Rocking your body to help.",
    ],
  },
  "Calf Raise": {
    setup: [
      "Stand with the balls of your feet on a step or platform.",
      "Let your heels hang off the edge.",
      "Keep your knees straight but not locked.",
    ],
    movement: [
      "Lower your heels until you feel a deep stretch.",
      "Pause for a second at the bottom.",
      "Rise up as high as you can onto your toes.",
    ],
    mistakes: [
      "Bouncing through short reps.",
      "Skipping the stretch at the bottom.",
      "Bending your knees to help.",
    ],
  },
  "Seated Calf Raise": {
    setup: [
      "Sit with the pad on your lower thighs.",
      "Put the balls of your feet on the platform.",
      "Release the safety lever.",
    ],
    movement: [
      "Lower your heels to a deep stretch.",
      "Pause at the bottom.",
      "Push up as high as you can.",
    ],
    mistakes: [
      "Bouncing at the bottom.",
      "Half reps.",
      "Using your hands to push the pad.",
    ],
  },

  // Abs
  Plank: {
    setup: [
      "Rest on your forearms with elbows under your shoulders.",
      "Straighten your legs behind you.",
      "Squeeze your glutes and brace your abs.",
    ],
    movement: [
      "Hold your body in a straight line.",
      "Breathe steadily.",
      "Stop when your form starts to break.",
    ],
    mistakes: [
      "Letting your hips sag.",
      "Pushing your hips up high.",
      "Holding your breath.",
    ],
  },
  Crunch: {
    setup: [
      "Lie on your back with knees bent and feet flat.",
      "Put your hands lightly by your head or on your chest.",
      "Press your lower back into the floor.",
    ],
    movement: [
      "Curl your shoulders off the floor, bringing your ribs toward your hips.",
      "Squeeze your abs at the top.",
      "Lower slowly.",
    ],
    mistakes: [
      "Pulling on your neck.",
      "Sitting all the way up with your hip flexors.",
      "Going fast with momentum.",
    ],
  },
  "Cable Crunch": {
    setup: [
      "Set a rope on a high pulley and kneel facing it.",
      "Hold the rope beside your head.",
      "Keep your hips still above your knees.",
    ],
    movement: [
      "Curl your torso down, bringing your elbows toward your thighs.",
      "Squeeze your abs at the bottom.",
      "Come back up slowly.",
    ],
    mistakes: [
      "Sitting back on your heels to pull with your hips.",
      "Pulling with your arms.",
      "Not rounding your spine.",
    ],
  },
  "Hanging Leg Raise": {
    setup: [
      "Hang from a bar with your arms straight.",
      "Pull your shoulders down slightly.",
      "Keep your legs together.",
    ],
    movement: [
      "Raise your legs by curling your hips up.",
      "Lift until your legs are at least parallel to the floor.",
      "Lower slowly without swinging.",
    ],
    mistakes: [
      "Swinging to get the legs up.",
      "Only lifting the legs without curling the hips.",
      "Dropping your legs fast.",
    ],
  },
  "Roman Chair Leg Raise": {
    setup: [
      "Stand in the station with your forearms on the pads.",
      "Press your back against the back pad.",
      "Let your legs hang straight.",
    ],
    movement: [
      "Raise your knees or straight legs by curling your hips up.",
      "Squeeze your abs at the top.",
      "Lower slowly with control.",
    ],
    mistakes: [
      "Swinging your legs.",
      "Arching your back off the pad.",
      "Only lifting the legs without curling the pelvis.",
    ],
  },
  // Corporais
  "Incline Push Up": {
    setup: [
      "Put your hands on a bench or box, a little wider than your shoulders.",
      "Walk your feet back until your body is one straight line.",
      "Brace your abs and squeeze your glutes.",
    ],
    movement: [
      "Lower your chest to the edge of the bench, elbows around 45°.",
      "Keep your body straight the whole way down.",
      "Push back up until your arms are straight.",
    ],
    mistakes: [
      "Letting your hips sag toward the floor.",
      "Flaring the elbows straight out.",
      "Stopping halfway instead of touching the bench.",
    ],
  },
  "Decline Push Up": {
    setup: [
      "Put your feet on a bench or box behind you.",
      "Place your hands on the floor a little wider than your shoulders.",
      "Brace your abs so your body stays in a straight line.",
    ],
    movement: [
      "Lower your chest toward the floor with control.",
      "Keep your elbows around 45° from your body.",
      "Push back up until your arms are straight.",
    ],
    mistakes: [
      "Letting your hips sag or pike up.",
      "Dropping your head instead of moving the whole body.",
      "Going too fast and losing control at the bottom.",
    ],
  },
  "Pike Push Up": {
    setup: [
      "Start in a push-up position, then walk your feet in and lift your hips high.",
      "Your body makes an upside-down V, hands shoulder width.",
      "Keep your legs as straight as you can.",
    ],
    movement: [
      "Bend your elbows and lower the top of your head toward the floor.",
      "Keep your hips high so the shoulders do the work.",
      "Press back up until your arms are straight.",
    ],
    mistakes: [
      "Letting the hips drop, which turns it into a regular push-up.",
      "Flaring the elbows straight out.",
      "Cutting the range short.",
    ],
  },
  "Bodyweight Squat": {
    setup: [
      "Stand with your feet about shoulder width, toes slightly out.",
      "Hold your arms in front of you for balance.",
      "Brace your abs and keep your chest up.",
    ],
    movement: [
      "Push your hips back and bend your knees.",
      "Go down until your thighs are at least parallel to the floor.",
      "Stand back up by pushing through your whole foot.",
    ],
    mistakes: [
      "Letting the knees cave in.",
      "Lifting the heels off the floor.",
      "Rounding your back at the bottom.",
    ],
  },
  "Bodyweight Lunge": {
    setup: [
      "Stand tall with your feet hip width apart.",
      "Put your hands on your hips or hold them in front of you.",
      "Brace your abs.",
    ],
    movement: [
      "Take a long step forward and lower your back knee toward the floor.",
      "Stop just before the knee touches, front shin close to vertical.",
      "Push through the front heel to return, then switch legs.",
    ],
    mistakes: [
      "Taking a step so short the front knee shoots far past the toes.",
      "Leaning the torso forward.",
      "Letting the front knee cave in.",
    ],
  },
  "Pistol Squat": {
    setup: [
      "Stand on one leg and hold the other leg straight in front of you.",
      "Reach your arms forward for balance.",
      "Hold on to a post or doorframe while you learn it.",
    ],
    movement: [
      "Push your hips back and squat down on the standing leg.",
      "Go as low as you can control, keeping the heel down.",
      "Drive back up through the whole foot.",
    ],
    mistakes: [
      "Lifting the heel of the standing leg.",
      "Letting the knee cave in.",
      "Dropping to the bottom without control.",
    ],
  },
  "Single-Leg Glute Bridge": {
    setup: [
      "Lie on your back with one knee bent and that foot flat on the floor.",
      "Lift the other leg straight or hold that knee to your chest.",
      "Arms on the floor by your sides.",
    ],
    movement: [
      "Push through the heel on the floor and lift your hips.",
      "Squeeze the glute at the top so your body forms a straight line.",
      "Lower slowly and repeat, then switch legs.",
    ],
    mistakes: [
      "Arching the lower back instead of using the glute.",
      "Letting the hips tilt to one side.",
      "Pushing through the toes.",
    ],
  },
  "Hollow Hold": {
    setup: [
      "Lie on your back with your arms overhead and legs straight.",
      "Press your lower back into the floor.",
      "Brace your abs hard.",
    ],
    movement: [
      "Lift your shoulders, arms and legs a few inches off the floor.",
      "Hold a banana shape, with the lower back still pressed down.",
      "Breathe and hold for the time you chose; reps count as seconds.",
    ],
    mistakes: [
      "Letting the lower back lift off the floor.",
      "Holding your breath.",
      "Lifting the legs too high so it gets easy.",
    ],
  },
};

// Mesmo exercício com outro nome
guides["Scott Curl"] = guides["Preacher Curl"];
guides["EZ-Bar Curl"] = guides["Barbell Curl"];

const byName = new Map(
  Object.entries(guides).map(([name, guide]) => [name.toLowerCase(), guide]),
);

const byNamePt = new Map(
  Object.entries(guidesPt).map(([name, guide]) => [name.toLowerCase(), guide]),
);

// Passo a passo no idioma atual; sem tradução, cai no inglês
export const getExerciseGuide = (name: string): ExerciseGuide | null => {
  const key = name.toLowerCase();
  if (getLanguage() === "pt-BR" && byNamePt.has(key)) {
    return byNamePt.get(key)!;
  }
  return byName.get(key) ?? null;
};

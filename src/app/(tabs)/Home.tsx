import { View, Text } from "react-native";
import WorkoutCard from "@/components/WorkoutCard";
import { mockWorkouts } from "@/data/mockWorkouts";
import { mockWeek } from "@/data/mockWeek";
import YourWeek from "@/components/YourWeek";
import { mockWorkoutHistory } from "@/data/mockWorkoutHistory";
import RecentWorkoutCard from "@/components/RecentWorkoutCard";
import { supabase } from "@/lib/supabase";
import { useEffect, useState } from "react";

export default function HomeScreen() {
  const [name, setName] = useState("");
  const getData = async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return [];
    }
    setName(user.user_metadata.name);
  };

  useEffect(() => {
    getData();
  }, []);

  return (
    <View className="flex-1 m-4 bg-[#0A0A0A]">
      <Text className="mt-24 text-3xl font-bold text-white">
        Welcome, {} 💪
      </Text>
      <Text className="text-2xl pt-12 font-bold text-white">
        Today's Workout:
      </Text>
      <WorkoutCard workout={mockWorkouts[0]} />
      <Text className="text-2xl pt-6 font-bold text-white">Your Week:</Text>
      <YourWeek week={mockWeek} />
      <Text className="text-2xl pt-6 font-bold text-white">
        Recent Workout:
      </Text>
      <RecentWorkoutCard history={mockWorkoutHistory[0]} />
    </View>
  );
}

import common from "@/i18n/ns/common";
import aiReview from "@/i18n/ns/aiReview";
import auth from "@/i18n/ns/auth";
import bodyPhotos from "@/i18n/ns/bodyPhotos";
import execute from "@/i18n/ns/execute";
import home from "@/i18n/ns/home";
import onboarding from "@/i18n/ns/onboarding";
import plan from "@/i18n/ns/plan";
import profile from "@/i18n/ns/profile";
import progress from "@/i18n/ns/progress";
import social from "@/i18n/ns/social";
import stats from "@/i18n/ns/stats";
import workout from "@/i18n/ns/workout";

const en = {
  ...common.en,
  aiReview: aiReview.en,
  auth: auth.en,
  bodyPhotos: bodyPhotos.en,
  execute: execute.en,
  home: home.en,
  onboarding: onboarding.en,
  plan: plan.en,
  profile: profile.en,
  progress: progress.en,
  social: social.en,
  stats: stats.en,
  workout: workout.en,
};

export type Dictionary = typeof en;
export default en;

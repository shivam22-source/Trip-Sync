import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  Compass,
  MapPin,
} from "lucide-react";
import { Link } from "react-router-dom";
import { api, getToken, setSession } from "../services/api";

const emptyForm = {
  name: "",
  profilePhoto: "",
  profilePhotoFile: null,
  bio: "",
  age: "",
  gender: "",
  city: "",
  occupation: "",
  languages: "",
  preferences: {
    vibe: "peaceful",
    budget: "medium",
    smoking: false,
    drinking: false,
  },
  travelProfile: {
    travelStyle: "",
    groupRole: "",
    pastTravel: "",
    currentLife: "",
    whyTravel: "",
    favoriteThings: "",
    boundaries: "",
  },
  compatibility: {
    spendingBehavior: "",
    expenseSplit: "",
    sleepSchedule: "",
    morningStyle: "",
    cleanliness: "",
    socialEnergy: "",
    foodPreference: "",
    activityPreference: "",
    travelPace: "",
    communicationStyle: "",
  },
};

const STEPS = [
  { id: "basics", label: "Basics", optional: false },
  { id: "about", label: "About", optional: true },
  { id: "vibe", label: "Vibe", optional: false },
  { id: "style", label: "Style", optional: true },
  { id: "habits", label: "Habits", optional: true },
  { id: "review", label: "Save", optional: false },
];

const HABIT_GROUPS = [
  {
    key: "sleepSchedule",
    label: "Sleep",
    options: [
      ["early", "Early sleeper"],
      ["late-night", "Late night"],
      ["flexible", "Flexible"],
    ],
  },
  {
    key: "morningStyle",
    label: "Mornings",
    options: [
      ["relaxed", "Relaxed"],
      ["packed", "Early start"],
    ],
  },
  {
    key: "foodPreference",
    label: "Food",
    options: [
      ["vegetarian", "Vegetarian"],
      ["non-veg", "Non-veg"],
      ["vegan", "Vegan"],
      ["flexible", "Flexible"],
      ["food-explorer", "Food explorer"],
    ],
  },
  {
    key: "socialEnergy",
    label: "Social energy",
    options: [
      ["introvert", "Quiet"],
      ["balanced", "Balanced"],
      ["extrovert", "Outgoing"],
    ],
  },
  {
    key: "travelPace",
    label: "Trip pace",
    options: [
      ["slow", "Slow & easy"],
      ["balanced", "Balanced"],
      ["packed", "Packed"],
    ],
  },
  {
    key: "spendingBehavior",
    label: "Spending",
    options: [
      ["strict", "Budget strict"],
      ["flexible", "Flexible"],
      ["luxury", "Comfort first"],
    ],
  },
  {
    key: "expenseSplit",
    label: "Splitting bills",
    options: [
      ["equal", "Equal split"],
      ["actual", "Pay my share"],
      ["flexible", "Flexible"],
    ],
  },
  {
    key: "cleanliness",
    label: "Room habits",
    options: [
      ["organized", "Organized"],
      ["chill", "Chill"],
      ["messy", "Relaxed"],
    ],
  },
  {
    key: "activityPreference",
    label: "Favorite vibe",
    options: [
      ["cafes", "Cafes"],
      ["trekking", "Trekking"],
      ["photography", "Photos"],
      ["party", "Nightlife"],
      ["relaxation", "Relaxing"],
      ["adventure", "Adventure"],
    ],
  },
  {
    key: "communicationStyle",
    label: "Talking style",
    options: [
      ["direct", "Direct"],
      ["quiet", "Quiet"],
      ["social", "Chatty"],
      ["planner", "Planner"],
    ],
  },
];

function ChipGroup({ options, value, onChange }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map(([optValue, label]) => {
        const active = value === optValue;
        return (
          <button
            key={optValue}
            type="button"
            onClick={() => onChange(active ? "" : optValue)}
            className={`rounded-full border px-3.5 py-2 text-xs font-semibold transition ${
              active
                ? "border-alpine bg-alpine text-white"
                : "border-line bg-paper text-ink-secondary hover:border-line-strong hover:bg-paper-sunk"
            }`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

function ProfilePage() {
  const [form, setForm] = useState(emptyForm);
  const [stepIndex, setStepIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [showMorePrompts, setShowMorePrompts] = useState(false);
  const [status, setStatus] = useState({
    loading: true,
    saving: false,
    error: "",
    success: "",
  });

  const localPhotoPreview = useMemo(
    () => (form.profilePhotoFile ? URL.createObjectURL(form.profilePhotoFile) : ""),
    [form.profilePhotoFile]
  );

  useEffect(() => {
    if (!localPhotoPreview) return undefined;
    return () => URL.revokeObjectURL(localPhotoPreview);
  }, [localPhotoPreview]);

  function fillForm(user) {
    setForm({
      name: user?.name || "",
      profilePhoto: user?.profilePhoto || "",
      profilePhotoFile: null,
      bio: user?.bio || "",
      age: user?.age || "",
      gender: user?.gender || "",
      city: user?.city || "",
      occupation: user?.occupation || "",
      languages: user?.languages || "",
      preferences: {
        vibe: user?.preferences?.vibe || "peaceful",
        budget: user?.preferences?.budget || "medium",
        smoking: Boolean(user?.preferences?.smoking),
        drinking: Boolean(user?.preferences?.drinking),
      },
      travelProfile: {
        travelStyle: user?.travelProfile?.travelStyle || "",
        groupRole: user?.travelProfile?.groupRole || "",
        pastTravel: user?.travelProfile?.pastTravel || "",
        currentLife: user?.travelProfile?.currentLife || "",
        whyTravel: user?.travelProfile?.whyTravel || "",
        favoriteThings: user?.travelProfile?.favoriteThings || "",
        boundaries: user?.travelProfile?.boundaries || "",
      },
      compatibility: {
        spendingBehavior: user?.compatibility?.spendingBehavior || "",
        expenseSplit: user?.compatibility?.expenseSplit || "",
        sleepSchedule: user?.compatibility?.sleepSchedule || "",
        morningStyle: user?.compatibility?.morningStyle || "",
        cleanliness: user?.compatibility?.cleanliness || "",
        socialEnergy: user?.compatibility?.socialEnergy || "",
        foodPreference: user?.compatibility?.foodPreference || "",
        activityPreference: user?.compatibility?.activityPreference || "",
        travelPace: user?.compatibility?.travelPace || "",
        communicationStyle: user?.compatibility?.communicationStyle || "",
      },
    });
  }

  useEffect(() => {
    async function fetchProfile() {
      try {
        const data = await api.getProfile();
        fillForm(data.user);
        setSession({ token: getToken(), user: data.user });
        setStatus((current) => ({ ...current, loading: false }));
      } catch (error) {
        setStatus((current) => ({
          ...current,
          loading: false,
          error: error.message,
        }));
      }
    }

    fetchProfile();
  }, []);

  function updateField(event) {
    const { files, name, type, value } = event.target;
    if (type === "file") {
      setForm((current) => ({ ...current, profilePhotoFile: files?.[0] || null }));
      return;
    }
    setForm((current) => ({ ...current, [name]: value }));
  }

  function setPreference(name, value) {
    setForm((current) => ({
      ...current,
      preferences: { ...current.preferences, [name]: value },
    }));
  }

  function setTravelField(name, value) {
    setForm((current) => ({
      ...current,
      travelProfile: { ...current.travelProfile, [name]: value },
    }));
  }

  function setHabit(name, value) {
    setForm((current) => ({
      ...current,
      compatibility: { ...current.compatibility, [name]: value },
    }));
  }

  function goToStep(nextIndex) {
    const clamped = Math.max(0, Math.min(STEPS.length - 1, nextIndex));
    if (clamped === stepIndex) return;
    if (stepIndex === 0 && clamped > 0 && !form.name.trim()) {
      setStatus((c) => ({ ...c, error: "Add your name to continue." }));
      return;
    }
    setStatus((c) => ({ ...c, error: "" }));
    setDirection(clamped > stepIndex ? 1 : -1);
    setStepIndex(clamped);
  }

  async function handleSave() {
    if (!form.name.trim()) {
      setStepIndex(0);
      setStatus((c) => ({ ...c, error: "Please enter your name first." }));
      return;
    }

    setStatus((current) => ({ ...current, saving: true, error: "", success: "" }));

    try {
      const profileData = new FormData();
      profileData.append("name", form.name);
      profileData.append("bio", form.bio);
      profileData.append("age", form.age);
      profileData.append("gender", form.gender);
      profileData.append("city", form.city);
      profileData.append("occupation", form.occupation);
      profileData.append("languages", form.languages);
      profileData.append("preferences", JSON.stringify(form.preferences));
      profileData.append("travelProfile", JSON.stringify(form.travelProfile));
      profileData.append("compatibility", JSON.stringify(form.compatibility));
      if (form.profilePhotoFile) {
        profileData.append("profilePhoto", form.profilePhotoFile);
      }

      const data = await api.updateProfile(profileData);
      fillForm(data.user);
      setSession({ token: getToken(), user: data.user });
      setStatus((current) => ({
        ...current,
        saving: false,
        success: "Profile saved! You’re all set to join trips.",
      }));
    } catch (error) {
      setStatus((current) => ({
        ...current,
        saving: false,
        error: error.message,
      }));
    }
  }

  const avatarSrc = localPhotoPreview || form.profilePhoto;
  const activeStep = STEPS[stepIndex];
  const progressPct = Math.round(((stepIndex + 1) / STEPS.length) * 100);
  const inputClass =
    "mt-1.5 h-11 w-full rounded-[10px] border border-line bg-paper px-3.5 text-base font-medium text-ink outline-none transition placeholder:text-faint focus:border-alpine focus:bg-surface sm:text-sm";

  const previewTags = [
    form.preferences.vibe,
    `${form.preferences.budget} budget`,
    form.travelProfile.travelStyle,
    form.travelProfile.groupRole,
    form.compatibility.foodPreference,
    form.compatibility.travelPace,
  ].filter(Boolean);

  if (status.loading) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-12">
        <div className="h-[420px] animate-pulse rounded-2xl border border-line bg-paper-sunk" />
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6 lg:py-12">
      {/* Slim Progress Header */}
      <div className="mb-6">
        <div className="flex items-center justify-between gap-4">
          <p className="text-xs font-semibold uppercase tracking-[0.1em] text-sage">
            Profile setup · Step {stepIndex + 1} of {STEPS.length}
          </p>
          <span className="money text-xs font-semibold text-muted">
            {progressPct}%
          </span>
        </div>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-paper-sunk">
          <motion.div
            className="h-full rounded-full bg-alpine"
            initial={false}
            animate={{ width: `${progressPct}%` }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          />
        </div>

        {/* Clickable step dots for quick jumping */}
        <div className="mt-4 flex gap-1.5 overflow-x-auto pb-1">
          {STEPS.map((step, idx) => {
            const isActive = idx === stepIndex;
            const isDone = idx < stepIndex;
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => goToStep(idx)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  isActive
                    ? "bg-alpine text-white"
                    : isDone
                      ? "bg-sage-soft text-sage"
                      : "bg-paper-sunk text-muted hover:text-ink"
                }`}
              >
                {isDone && <Check size={12} />}
                {step.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Animated Step Card */}
      <div className="overflow-hidden rounded-2xl border border-line bg-surface">
        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={activeStep.id}
            custom={direction}
            initial={{ opacity: 0, x: direction * 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: direction * -24 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="p-6 sm:p-8"
          >
            {/* Card 1: Basics */}
            {activeStep.id === "basics" && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.09em] text-muted">
                  Takes less than a minute
                </p>
                <h1 className="mt-1.5 font-display text-3xl font-medium text-ink">
                  Let’s start with the basics.
                </h1>

                <div className="mt-6 flex items-center gap-4">
                  <label className="group relative grid h-20 w-20 shrink-0 cursor-pointer place-items-center overflow-hidden rounded-full border border-line bg-alpine-soft text-alpine">
                    {avatarSrc ? (
                      <img
                        src={avatarSrc}
                        alt={form.name || "Profile"}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="font-display text-2xl font-medium">
                        {form.name?.charAt(0)?.toUpperCase() || "T"}
                      </span>
                    )}
                    <span className="absolute inset-x-0 bottom-0 flex justify-center bg-[#16241E]/60 py-1 text-white">
                      <Camera size={13} />
                    </span>
                    <input
                      type="file"
                      name="profilePhoto"
                      accept="image/*"
                      onChange={updateField}
                      className="sr-only"
                    />
                  </label>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink">Profile photo</p>
                    <p className="text-xs text-muted">
                      Optional — tap the circle to add a clear picture.
                    </p>
                  </div>
                </div>

                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  <label className="block sm:col-span-2">
                    <span className="text-xs font-semibold text-ink-secondary">
                      Full name *
                    </span>
                    <input
                      name="name"
                      value={form.name}
                      onChange={updateField}
                      placeholder="Shivam Kumar"
                      className={inputClass}
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-semibold text-ink-secondary">Age</span>
                    <input
                      name="age"
                      type="number"
                      min="18"
                      max="100"
                      value={form.age}
                      onChange={updateField}
                      placeholder="23"
                      className={`${inputClass} money`}
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-semibold text-ink-secondary">Gender</span>
                    <select
                      name="gender"
                      value={form.gender}
                      onChange={updateField}
                      className={inputClass}
                    >
                      <option value="">Select</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                      <option value="prefer-not-to-say">Prefer not to say</option>
                    </select>
                  </label>
                  <label className="block sm:col-span-2">
                    <span className="text-xs font-semibold text-ink-secondary">City</span>
                    <input
                      name="city"
                      value={form.city}
                      onChange={updateField}
                      placeholder="Delhi, Pune, Jaipur..."
                      className={inputClass}
                    />
                  </label>
                </div>
              </div>
            )}

            {/* Card 2: Quick Intro (Optional) */}
            {activeStep.id === "about" && (
              <div>
                <span className="inline-flex rounded-full bg-paper-sunk px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
                  Optional
                </span>
                <h1 className="mt-2.5 font-display text-3xl font-medium text-ink">
                  A quick hello to future hosts.
                </h1>
                <p className="mt-1.5 text-sm text-muted">
                  Skip anything you don’t want to fill right now.
                </p>

                <div className="mt-6 space-y-4">
                  <label className="block">
                    <span className="text-xs font-semibold text-ink-secondary">
                      What do you do?
                    </span>
                    <input
                      name="occupation"
                      value={form.occupation}
                      onChange={updateField}
                      placeholder="Student, designer, developer..."
                      className={inputClass}
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-semibold text-ink-secondary">
                      Languages you speak
                    </span>
                    <input
                      name="languages"
                      value={form.languages}
                      onChange={updateField}
                      placeholder="Hindi, English, Marathi"
                      className={inputClass}
                    />
                  </label>
                  <label className="block">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-ink-secondary">
                        Short bio
                      </span>
                      <span className="money text-[11px] text-faint">
                        {form.bio.length}/240
                      </span>
                    </div>
                    <textarea
                      name="bio"
                      value={form.bio}
                      onChange={updateField}
                      rows={3}
                      maxLength={240}
                      placeholder="One or two lines about you as a travel buddy..."
                      className="mt-1.5 w-full resize-none rounded-[10px] border border-line bg-paper px-3.5 py-2.5 text-base font-medium text-ink outline-none transition placeholder:text-faint focus:border-alpine focus:bg-surface sm:text-sm"
                    />
                  </label>
                </div>
              </div>
            )}

            {/* Card 3: Trip Vibe & Budget */}
            {activeStep.id === "vibe" && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.09em] text-muted">
                  Just tap your picks
                </p>
                <h1 className="mt-1.5 font-display text-3xl font-medium text-ink">
                  What kind of trips fit you?
                </h1>

                <div className="mt-6 space-y-6">
                  <div>
                    <p className="mb-2.5 text-xs font-semibold text-ink-secondary">
                      Usual trip vibe
                    </p>
                    <ChipGroup
                      value={form.preferences.vibe}
                      onChange={(val) => setPreference("vibe", val || "peaceful")}
                      options={[
                        ["peaceful", "Peaceful"],
                        ["adventure", "Adventure"],
                        ["party", "Party"],
                        ["luxury", "Luxury"],
                      ]}
                    />
                  </div>

                  <div>
                    <p className="mb-1 text-xs font-semibold text-ink-secondary">
                      Comfort daily budget <span className="font-normal text-faint">(stay, food & local travel)</span>
                    </p>
                    <ChipGroup
                      value={form.preferences.budget}
                      onChange={(val) => setPreference("budget", val || "medium")}
                      options={[
                        ["low", "Budget · ₹500–1,200/day"],
                        ["medium", "Comfort · ₹1,200–3,000/day"],
                        ["high", "Premium · ₹3,000+/day"],
                      ]}
                    />
                  </div>

                  <div className="space-y-2.5 border-t border-line-subtle pt-5">
                    <label className="flex cursor-pointer items-center justify-between rounded-xl border border-line bg-paper px-4 py-3 text-sm font-medium text-ink">
                      <span>Comfortable with smoking</span>
                      <input
                        type="checkbox"
                        checked={form.preferences.smoking}
                        onChange={(e) => setPreference("smoking", e.target.checked)}
                        className="h-4 w-4 accent-alpine"
                      />
                    </label>
                    <label className="flex cursor-pointer items-center justify-between rounded-xl border border-line bg-paper px-4 py-3 text-sm font-medium text-ink">
                      <span>Comfortable with drinking</span>
                      <input
                        type="checkbox"
                        checked={form.preferences.drinking}
                        onChange={(e) => setPreference("drinking", e.target.checked)}
                        className="h-4 w-4 accent-alpine"
                      />
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* Card 4: Travel Style (Optional) */}
            {activeStep.id === "style" && (
              <div>
                <span className="inline-flex rounded-full bg-paper-sunk px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
                  Optional
                </span>
                <h1 className="mt-2.5 font-display text-3xl font-medium text-ink">
                  How do you travel in a group?
                </h1>

                <div className="mt-6 space-y-5">
                  <div>
                    <p className="mb-2.5 text-xs font-semibold text-ink-secondary">
                      Travel style
                    </p>
                    <ChipGroup
                      value={form.travelProfile.travelStyle}
                      onChange={(val) => setTravelField("travelStyle", val)}
                      options={[
                        ["planner", "Planner"],
                        ["flexible", "Flexible"],
                        ["slow-travel", "Slow travel"],
                        ["social", "Social"],
                        ["quiet", "Quiet"],
                      ]}
                    />
                  </div>

                  <div>
                    <p className="mb-2.5 text-xs font-semibold text-ink-secondary">
                      Your role in the group
                    </p>
                    <ChipGroup
                      value={form.travelProfile.groupRole}
                      onChange={(val) => setTravelField("groupRole", val)}
                      options={[
                        ["organizer", "Organizer"],
                        ["photographer", "Photographer"],
                        ["navigator", "Navigator"],
                        ["food-explorer", "Food explorer"],
                        ["easy-going", "Easy-going"],
                      ]}
                    />
                  </div>

                  <label className="block">
                    <span className="text-xs font-semibold text-ink-secondary">
                      Why do you enjoy group trips?
                    </span>
                    <textarea
                      value={form.travelProfile.whyTravel}
                      onChange={(e) => setTravelField("whyTravel", e.target.value)}
                      rows={2}
                      placeholder="Meet new people, split costs, share memories..."
                      className="mt-1.5 w-full resize-none rounded-[10px] border border-line bg-paper px-3.5 py-2.5 text-base font-medium text-ink outline-none transition placeholder:text-faint focus:border-alpine focus:bg-surface sm:text-sm"
                    />
                  </label>

                  <label className="block">
                    <span className="text-xs font-semibold text-ink-secondary">
                      Any comfort notes or boundaries?
                    </span>
                    <textarea
                      value={form.travelProfile.boundaries}
                      onChange={(e) => setTravelField("boundaries", e.target.value)}
                      rows={2}
                      placeholder="Prefer no loud music after midnight, early mornings..."
                      className="mt-1.5 w-full resize-none rounded-[10px] border border-line bg-paper px-3.5 py-2.5 text-base font-medium text-ink outline-none transition placeholder:text-faint focus:border-alpine focus:bg-surface sm:text-sm"
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => setShowMorePrompts((v) => !v)}
                    className="text-xs font-semibold text-alpine hover:underline"
                  >
                    {showMorePrompts ? "Hide extra questions" : "+ Add more about past trips (optional)"}
                  </button>

                  {showMorePrompts && (
                    <div className="space-y-4 border-t border-line-subtle pt-4">
                      {[
                        ["pastTravel", "Places you’ve travelled before"],
                        ["currentLife", "What you’re currently up to"],
                        ["favoriteThings", "What you enjoy most on trips"],
                      ].map(([key, label]) => (
                        <label key={key} className="block">
                          <span className="text-xs font-semibold text-ink-secondary">
                            {label}
                          </span>
                          <input
                            value={form.travelProfile[key]}
                            onChange={(e) => setTravelField(key, e.target.value)}
                            className={inputClass}
                          />
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Card 5: Quick Habit Tap-Chips (Optional) */}
            {activeStep.id === "habits" && (
              <div>
                <span className="inline-flex rounded-full bg-paper-sunk px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
                  Optional · 1-tap picks
                </span>
                <h1 className="mt-2.5 font-display text-3xl font-medium text-ink">
                  A few quick habits.
                </h1>
                <p className="mt-1.5 text-sm text-muted">
                  Pick whichever matters to you — helps avoid surprises on the trip.
                </p>

                <div className="mt-6 space-y-5">
                  {HABIT_GROUPS.map((group) => (
                    <div key={group.key}>
                      <p className="mb-2 text-xs font-semibold text-ink-secondary">
                        {group.label}
                      </p>
                      <ChipGroup
                        options={group.options}
                        value={form.compatibility[group.key]}
                        onChange={(val) => setHabit(group.key, val)}
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Card 6: Preview & Save */}
            {activeStep.id === "review" && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.09em] text-sage">
                  Almost done
                </p>
                <h1 className="mt-1.5 font-display text-3xl font-medium text-ink">
                  Here’s how hosts will see you.
                </h1>

                <div className="mt-6 rounded-2xl border border-line bg-paper p-5">
                  <div className="flex items-center gap-4">
                    <span className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-full bg-alpine-soft font-display text-xl font-medium text-alpine">
                      {avatarSrc ? (
                        <img
                          src={avatarSrc}
                          alt={form.name || "Profile"}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        form.name?.charAt(0)?.toUpperCase() || "T"
                      )}
                    </span>
                    <div className="min-w-0">
                      <h2 className="truncate font-display text-2xl font-medium text-ink">
                        {form.name || "Your name"}
                      </h2>
                      <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted">
                        {form.age && <span className="money">{form.age}</span>}
                        {form.city && (
                          <>
                            <MapPin size={12} />
                            <span>{form.city}</span>
                          </>
                        )}
                        {form.occupation && <span>· {form.occupation}</span>}
                      </p>
                    </div>
                  </div>

                  {form.bio && (
                    <p className="mt-4 text-sm leading-6 text-ink-secondary">
                      {form.bio}
                    </p>
                  )}

                  {previewTags.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {previewTags.map((tag, idx) => (
                        <span
                          key={`${tag}-${idx}`}
                          className="rounded-full border border-line bg-surface px-2.5 py-1 text-xs font-medium capitalize text-ink-secondary"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {status.success && (
                  <div className="mt-5 flex flex-col gap-3 rounded-xl border border-sage-line bg-sage-soft p-4 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm font-semibold text-sage">
                      {status.success}
                    </p>
                    <Link
                      to="/trips"
                      className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-alpine px-4 text-xs font-semibold text-white"
                    >
                      <Compass size={14} />
                      Explore trips
                    </Link>
                  </div>
                )}
              </div>
            )}

            {status.error && (
              <p className="mt-5 rounded-xl border border-terracotta-line bg-terracotta-soft px-3.5 py-2.5 text-sm font-medium text-terracotta">
                {status.error}
              </p>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Clean Card Navigation Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-line bg-paper/60 px-5 py-4 sm:px-8">
          <button
            type="button"
            onClick={() => goToStep(stepIndex - 1)}
            disabled={stepIndex === 0}
            className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-line-strong bg-surface px-4 text-sm font-semibold text-ink transition hover:bg-surface-hover disabled:opacity-40"
          >
            <ArrowLeft size={15} />
            Back
          </button>

          <div className="flex items-center gap-2.5">
            {activeStep.optional && stepIndex < STEPS.length - 1 && (
              <button
                type="button"
                onClick={() => goToStep(stepIndex + 1)}
                className="h-10 rounded-[10px] px-3.5 text-sm font-semibold text-muted transition hover:text-ink"
              >
                Skip for now
              </button>
            )}

            {stepIndex < STEPS.length - 1 ? (
              <button
                type="button"
                onClick={() => goToStep(stepIndex + 1)}
                className="inline-flex h-10 items-center gap-1.5 rounded-[10px] bg-alpine px-5 text-sm font-semibold text-white transition hover:bg-alpine-hover"
              >
                Next
                <ArrowRight size={15} />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSave}
                disabled={status.saving}
                className="inline-flex h-10 items-center gap-1.5 rounded-[10px] bg-alpine px-6 text-sm font-semibold text-white transition hover:bg-alpine-hover disabled:opacity-60"
              >
                <Check size={15} />
                {status.saving ? "Saving…" : "Save profile"}
              </button>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}

export default ProfilePage;

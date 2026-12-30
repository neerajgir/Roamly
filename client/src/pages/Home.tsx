import PageLayout from "@/components/PageLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { APP_NAME, glass } from "@/lib/helpers";
import type { RootState } from "@/redux/store";
import { ArrowRight, Check, Coins, History, Plane, Sparkles } from "lucide-react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import World from "@svg-maps/world";
import { useState } from "react";
import { motion } from "motion/react";
import { FaCoins } from "react-icons/fa";

interface MapState {
  id: string;
  path: string;
  name: string;
}

const countries = [
  { name: "USA", x: 245, y: 230 },
  { name: "Brazil", x: 345, y: 435 },
  { name: "France", x: 495, y: 195 },
  { name: "Italy", x: 525, y: 218 },
  { name: "Egypt", x: 570, y: 275 },
  { name: "Turkey", x: 575, y: 225 },
  { name: "UAE", x: 645, y: 278 },
  { name: "Thailand", x: 775, y: 315 },
  { name: "Japan", x: 892, y: 245 },
  { name: "Australia", x: 875, y: 485 },
];

const route = countries
  .map((c, index) => `${index === 0 ? "M" : "L"} ${c.x} ${c.y}`)
  .join(" ");

const features = [
  {
    title: "Plan a trip",
    text: "Generate a personalized AI travel itineraries based on your budget, dates and interests.",
    icon: Plane,
    path: "/plan-trip"
  },
  {
    title: "Previous trip",
    text: "Explore, revisit and share your saved travel plans in one plans.",
    icon: History,
    path: "/trips"
  },
  {
    title: "Buy trip coins",
    text: "Recharge your Trip Coins and unlock more personalized AI travel plans.",
    icon: Coins,
    path: "/home#coins"
  }
]

interface CoinPack {
  coins: number;
  price: number;
  note: string;
  popular?: boolean;
}

const coinPack: CoinPack[] = [
  {
    coins: 100,
    price: 19,
    note: "Good for a trip or two",
  },
  {
    coins: 300,
    price: 49,
    note: "Best for frequent travelers",
    popular: true
  },
  {
    coins: 700,
    price: 99,
    note: "Ideal for multi-stop world tours",
  }
];


const Home = () => {
  const { user } = useSelector((state: RootState) => state.auth);
  const firstName = user?.name?.split(" ")[0];
  const tripCoins = user?.tripCoins;
  const navigate = useNavigate();
  const [hovered, setHovered] = useState("");

  return (
    <PageLayout>
      <section className="pb-12 sm:pb-16 lg:pt-6 ">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          {/* text */}
          <div className="text-center lg:text-left">
            <Badge className="gap-1 border-blue-200 bg-white/70 text-blue-700 py-1 px-1 text-xs">
              <Sparkles className="w-3.5 h-3.5" /> Trip Planning With AI
            </Badge>
            <h1 className="mt-5 text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">
              {firstName ? `${firstName}, Plan` : "Plan"} your next trip in{" "}
              <span className="bg-linear-to-r from-blue-600 to-sky-500 bg-clip-text text-transparent">
                minutes, not days.
              </span>
            </h1>
            <p className="mx-auto mt-5 max-w-lg text-base text-slate-600 sm:text-lg lg:mx-0">
              Give us your dates, budget and what you enjoy, {APP_NAME} puts
              together a day-by-day plan that you can change however you like.
            </p>
            <div className="mt-7 flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:justify-start">
              <Button
                onClick={() => navigate("/plan-trip")}
                className="h-12 w-full gap-2 rounded-xl bg-blue-600 px-6 text-base text-white shadow-lg shadow-blue-600/25 hover:bg-blue-700 sm:w-auto"
              >
                Plan a trip <ArrowRight className="w-4 h-4" />
              </Button>
              <Button
                variant="outline"
                className="h-12 w-full rounded-xl border-blue-200 bg-white/60 px-6 text-base text-slate-800 hover:bg-white sm:w-auto"
                onClick={() => navigate("/trips")}
              >
                See my trips
              </Button>
            </div>
            <dl className="mx-auto mt-10 grid max-w-md grid-cols-3 gap-4 text-center lg:mx-0 lg:text-left">
              {[
                ["Day-wise", "itineraries"],
                ["Budget", "aware"],
                ["Watch", "anything"],
              ].map(([a, b]) => (
                <div key={a}>
                  <dt className="text-lg font-bold text-slate-900 sm:text-xl">
                    {a}
                  </dt>
                  <dd className="text-xs text-slate-500 sm:text-sm">{b}</dd>
                </div>
              ))}
            </dl>
          </div>
          {/* map */}
          <div className="relative mx-auto w-full max-w-md">
            <div className={`rounded-3xl p-4 sm:p-6 ${glass}`}>
              <svg
                viewBox={World.viewBox}
                className="mx-auto w-full max-w-[18rem] sm:max-w-xs"
              >
                {World.locations.map((state: MapState) => (
                  <path
                    key={state.id}
                    d={state.path}
                    className="cursor-pointer fill-blue-100 stroke-blue-300 transition-colors hover:fill-blue-300"
                    strokeWidth={1}
                    onMouseEnter={() => setHovered(state.name ?? "")}
                    onMouseLeave={() => setHovered("")}
                    onClick={() => setHovered(state.name ?? "")}
                  />
                ))}

                <motion.path
                  d={route}
                  fill="none"
                  stroke="#3b82f6"
                  strokeWidth={1.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 2.5, ease: "easeInOut" }}
                />
                {countries.map(({ name, x, y }) => (
                  <g className="pointer-events-none" key={name}>
                    <circle
                      cx={x}
                      cy={y}
                      r={6}
                      fill="#2563eb"
                      stroke="white"
                      strokeWidth={2}
                    />
                    <text
                      x={x + 10}
                      y={y + 10}
                      fontSize={18}
                      fill="#0f172a"
                      stroke="white"
                      strokeWidth={4}
                      paintOrder="stroke"
                    >
                      {name}
                    </text>
                  </g>
                ))}
              </svg>
              <p className="mt-1 h-5 text-center text-sm text-slate-500">
                {hovered || "Tap a country"}
              </p>
            </div>
            <motion.div
              animate={{ y: [0, -8, 0] }}
              transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
              className={`absolute -left-4 top-10 hidden rounded-xl px-3 py-2 text-sm sm:block lg:-left-10 ${glass}`}
            >
              <p className="font-semibold">Italy - 7 days</p>
              <p className="text-xs text-slate-500">Around $3,800</p>
            </motion.div>
            <motion.div
              animate={{ y: [0, 8, 0] }}
              transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
              className={`absolute -right-4 bottom-16 hidden rounded-xl px-3 py-2 text-sm sm:block lg:-right-8 ${glass}`}
            >
              <p className="font-semibold">Thailand - 10 days</p>
              <p className="text-xs text-slate-500">Around $1,500</p>
            </motion.div>
          </div>
        </div>
      </section>
      <section className="py-12 sm:py-16">
        <div className="mx-auto max-w-xl text-center">
          <h2 className="text-2xl font-bold sm:text-3xl">Everything for the trip, in one place.</h2>
          <p className="mt-3 text-slate-600">
            Start from any of these.
          </p>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({title, text, icon:Icon, path})=>(
            <button key={title} onClick={()=>navigate(path)} className={`group rounded-2xl p-6 text-left transition hover:-translate-y-1 hover:bg-white/80 ${glass}`}>
              <Icon className="h-6 w-6 text-blue-600"/>
              <h2 className="mt-4 text-lg font-semibold">
                {title}
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">{text}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-blue-600">Open <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1"/></span>
            </button>
          ))}
        </div>
      </section>
      <section id="coins" className="scroll-mt-20 py-12 sm:py-16"> 
          <div className="mx-auto max-w-xl text-center">
            <h2 className="text-2xl font-bold sm:text-3xl">
              Trip Coins
            </h2>
            <p className="mt-3 text-slate-600">
              Each plan uses some coins. You have <span className="font-semibold text-slate-900">{tripCoins}</span> right now.
            </p>
          </div>
          <div className="mx-auto mt-10 grid max-w-4xl gap-4 sm:grid-cols-3">
            {coinPack.map(({coins, price, note, popular})=>(
              <div key={coins} className={`flex flex-col rounded-2xl p-6 ${glass} ${popular ? "ring-2 right-blue-500" : ""}`}>
                <p className="text-sm text-slate-500">
                  {note}
                </p>
                <p className="mt-2 flex items-center gap-2 text-2xl font-bold">
                  <FaCoins className="text-lg text-blue-600"/> {coins}
                </p>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600">
                  <Check className="h-4 w-4 text-blue-600"/> One time, No subscription
                </p>
                <Button className={`mt-6 rounded-lg ${popular ? "bg-blue-600 text-white hover:bg-blue-700" : "border border-blue-200 bg-white/70 text-slate-900 hover:bg-white"}`}>
                Buy for ${price}
                </Button>
              </div>
            ))}
          </div>
      </section>
      <section className="pb-8">
        <div className="rounded-3xl bg-linear-to-br from-blue-600 to-sky-500 px-6 py-10 text-center text-white shadow-xl shadow-blue-600/20 sm:py-14">
        <h2 className="text-2xl font-bold sm:text-3xl">Got a place in mind?</h2>
        <p className="mx-auto mt-3 max-w-md text-blue-50">
          Start with the destination, we'll sort the rest out with you.
        </p>
        <Button onClick={()=>navigate("/plan-trip")} className="mt-6 h-12 rounded-xl bg-white px-6 text-blue-700 hove:bg-blue-50">
          Plan a trip <ArrowRight className="ml-2 h-4 w-4"/>
        </Button>
        </div>
      </section>
    </PageLayout>
  );
};

export default Home;

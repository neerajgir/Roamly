import { Plane } from "lucide-react";
import { motion } from "motion/react";
import type { ReactNode } from "react";
import Navbar from "./Navbar";
import Footer from "./Footer";

const PageLayout = ({children}:{children: ReactNode}) => {
  return (
    <main className="relative min-h-screen overflow-hidden bg-linear-to-b from-[#e8f0ff] via-white to-[#f3f7ff] text-slate-900">
        <div className="pointer-events-none absolute -left-32 top-24 h-72 w-72 rounded-full bg-blue-300/40 blur-3xl sm:h-96 sm:w-96"/>
        <div className="pointer-events-none absolute -right-24 top-120 h-72 w-72 rounded-full bg-blue-300/40 blur-3xl sm:h-96 sm:w-96"/>
        <motion.div
        className="pointer-events-none absolute left-0 top-24 z-10 flex items-center sm:top-28"
        initial={{ x: "-20vw" }}
        animate={{ x: "110vw", y: [0, -25, 0, 25, 0] }}
        transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
      >
        <div className="h-px w-32 bg-linear-to-r from-transparent to-blue-500" />
        <Plane className="h-9 w-9 rotate-45 text-blue-600" />
      </motion.div>

      <Navbar/>

      <motion.div 
      initial={{opacity: 0, y:20}}
      animate={{opacity:1, y:0}}
      transition={{duration: 0.5}}
      className="relative mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        {children}
      </motion.div>
      <Footer/>

    </main>
  )
}

export default PageLayout
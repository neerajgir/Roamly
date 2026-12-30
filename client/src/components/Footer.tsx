import { APP_NAME } from "@/lib/helpers";
import logo from "../assets/icon.png"
import { useNavigate } from "react-router-dom";

const Footer = () => {
    const navigate = useNavigate();
  return (
    <footer className="relative border-t border-white/80 bg-white/50  backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-slate-600 sm:px-6 md:flex-row">
      <div className="flex items-center gap-2">
        <img src={logo} alt={APP_NAME} className="w-7 h-7 object-contain" />
        <span>© {new Date().getFullYear()} {APP_NAME}</span>
      </div>
      <div className="flex flex-wrap justify-center gap-x-6 gap-y-2">
        <button onClick={()=>navigate("/plan-trip")} className="hover:text-slate-900">Plan Trip</button>
        <button onClick={()=>navigate("/trips")} className="hover:text-slate-900">My Trips</button>
        <button onClick={()=>navigate("/home")} className="hover:text-slate-900">Home</button>
      </div>
      </div>
    </footer>
  );
};

export default Footer;

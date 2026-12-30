import { APP_NAME } from "@/lib/helpers";
import { useNavigate } from "react-router-dom";
import logo from "../assets/icon.png";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "@/redux/store";
import { FaCoins } from "react-icons/fa";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";
import { Button } from "./ui/button";
import api from "@/lib/axios";
import { logOutUser } from "@/redux/authSlice";

const Navbar = () => {
  const navigate = useNavigate();
  const { user } = useSelector((state: RootState) => state.auth);
  const [showLogout, setShowLogout] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const dispatch = useDispatch<AppDispatch>();
    const handleLogout = async () => {
        try {
            setLoggingOut(true);
            setLogoutError("")
            await api.post("/auth/logout");
            dispatch(logOutUser())
            navigate("/login", {replace: true});
            setLoggingOut(false)
        } catch (error) {
            console.error(error)
            setLogoutError("Couldn't log out, try again")
            setLoggingOut(false)
        }
    }
  return (
    <header className="sticky top-0 z-40 border-b border-white/80 bg-white/60 backdrop-blur-xl">
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <button
          onClick={() => navigate("/home")}
          className="flex items-center gap-2"
        >
          <img src={logo} alt={APP_NAME} className="h-8 w-8 object-contain" />
          <h1 className="text-lg font-semibold">{APP_NAME}</h1>
        </button>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            onClick={() => navigate("/home#coins")}
            className="flex items-center gap-1.5 rounded-full border border-blue-200 bg-white/70 px-3 py-1 text-sm text-blue-700 hover:bg-white"
          >
            <FaCoins className="text-xs" />
            {user?.tripCoins || 0}
          </button>

          <DropdownMenu>
            <DropdownMenuTrigger className="flex items-center gap-2 outline-none">
              <Avatar className="size-8">
                <AvatarImage
                  src={user?.photoUrl ?? undefined}
                  alt={user?.name || "User"}
                  className="size-full object-cover"
                />
                <AvatarFallback className="bg-blue-600 text-white">
                  {user?.name?.charAt(0).toUpperCase() || "U"}
                </AvatarFallback>
              </Avatar>
              <span className="hidden max-w-28 truncate text-sm lg:block">
                {user?.name || "User"}
              </span>
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end" className="w-44">
              {user?.role === "ADMIN" && (
                <DropdownMenuItem onClick={() => navigate("/admin")}>
                  Admin Dashboard
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onClick={() => navigate("/trips")}>
                Previous Trips
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => navigate("/plan-trip")}>
                Plan a trip
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => navigate("/home#coins")}>
                Buy coins
              </DropdownMenuItem>
              <DropdownMenuItem>Transaction History</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-red-600 focus:text-red-600"
                onClick={() => setShowLogout(true)}
              >
                Logout
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Dialog open={showLogout} onOpenChange={setShowLogout}>
            <DialogContent className="max-w-sm">
              <DialogHeader>
                <DialogTitle>Log out?</DialogTitle>
              </DialogHeader>
              <DialogDescription>
                You'll need to sign in again next time.
              </DialogDescription>
              {logoutError && (
                <p className="text-sm text-red-600" role="alert">
                  {logoutError}
                </p>
              )}
              <DialogFooter>
                <Button
                  variant="outline"
                  disabled={loggingOut}
                  onClick={() => setShowLogout(false)}
                >
                  Cancel
                </Button>
                <Button variant="destructive" onClick={handleLogout} disabled={loggingOut}>
                  {loggingOut ? "Logging out..." : "Log out"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </nav>
    </header>
  );
};

export default Navbar;

import type { RootState } from "@/redux/store";
import { useSelector } from "react-redux";
import LoadingScreen from "./LoadingScreen";
import { Navigate, Outlet } from "react-router-dom";

const ProtectedRoute = () => {
  const {loading, isAuthenticated} = useSelector((state:RootState)=>state.auth);

  if(loading){
    return <LoadingScreen/>
  }

  if(!isAuthenticated) {
    return <Navigate to="/login" replace/>
  }

  return <Outlet/>
}

export default ProtectedRoute
import { Navigate, Route, Routes } from "react-router-dom";
import Home from "./pages/Home";
import Login from "./pages/Login";
import { useEffect } from "react";
import axios from "axios";
import api from "./lib/axios";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "./redux/store";
import { setLoading, setUser } from "./redux/authSlice";
import LoadingScreen from "./components/LoadingScreen";
import ProtectedRoute from "./components/ProtectedRoute";
import NotFound from "./pages/NotFound";
import PlanTrip from "./pages/PlanTrip";


function App() {
  const dispatch = useDispatch<AppDispatch>();
  const {loading, isAuthenticated} =useSelector((state:RootState)=>state.auth)
  useEffect(()=>{
    let active = true;
    let attempts = 0;
    const checkAuth = async () => {
      try {
        const {data} = await api.get("/auth/user");
        if (active) dispatch(setUser(data.user))
      } catch (error) {
        if (!active) return;
        if (axios.isAxiosError(error) && [400, 401].includes(error.response?.status ?? 0)) {
          dispatch(setUser(null))
          return;
        }
        console.error(error)
        if (++attempts < 3) {
          setTimeout(checkAuth, 2000);
        } else {
          dispatch(setLoading(false))
        }
      }
    }
    checkAuth();
    return () => { active = false; };
  },[dispatch])
  if(loading){
    return <LoadingScreen/>
  }
  return (
    <Routes>
      <Route path="/login" element={isAuthenticated ? <Navigate to="/home"/> : <Login/>}/>
      <Route element={<ProtectedRoute/>}>
      <Route path="/home" element={<Home/>}/>
      <Route path="/plan-trip" element={<PlanTrip/>}/>
      </Route>
      <Route path="/" element={<Navigate to={isAuthenticated ? "/home" : "/login"}/>}/>
      <Route path="*" element={<NotFound/>}/>
    </Routes>
  )
}

export default App
import { Navigate, Route, Routes } from "react-router-dom";
import Home from "./pages/Home";
import Login from "./pages/Login";
import { useEffect } from "react";
import api from "./lib/axios";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "./redux/store";
import { setUser } from "./redux/authSlice";
import LoadingScreen from "./components/LoadingScreen";
import ProtectedRoute from "./components/ProtectedRoute";
import NotFound from "./pages/NotFound";


function App() {
  const dispatch = useDispatch<AppDispatch>();
  const {loading, isAuthenticated} =useSelector((state:RootState)=>state.auth)
  useEffect(()=>{
    const checkAuth = async () => {
      try {
        const {data} = await api.get("/auth/user");
        dispatch(setUser(data.user))
      } catch (error) {
        console.log(error)
        dispatch(setUser(null))
      }
    }
    checkAuth();
  },[dispatch])
  if(loading){
    return <LoadingScreen/>
  }
  return (
    <Routes>
      <Route path="/login" element={isAuthenticated ? <Navigate to="/home"/> : <Login/>}/>
      <Route element={<ProtectedRoute/>}>
      <Route path="/home" element={<Home/>}/>
      </Route>
      <Route path="/" element={<Navigate to={isAuthenticated ? "/home" : "/login"}/>}/>
      <Route path="*" element={<NotFound/>}/>
    </Routes>
  )
}

export default App
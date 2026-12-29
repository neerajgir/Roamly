import type { RootState } from "@/redux/store";
import { useSelector } from "react-redux";

const Home = () => {
  const {user} = useSelector((state:RootState)=>state.auth)
  return (
    <div className="text-3xl text-gray-400">
        {user?.name}
    </div>
  )
}

export default Home
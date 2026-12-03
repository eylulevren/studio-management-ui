import { studio } from "../data/studioData";
export default function Toolbar(){
    return(
        <header>
            <p>{studio.name}</p>
            <h1>yönetim paneli</h1>
        </header>
    )
}
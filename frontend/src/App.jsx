// App root — sets up react-router with the 3-page journey.

import { BrowserRouter, Routes, Route } from "react-router-dom";
import SchemeSelectPage from "./pages/SchemeSelectPage";
import UploadVerifyPage from "./pages/UploadVerifyPage";
import ResultPage from "./pages/ResultPage";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<SchemeSelectPage />} />
        <Route path="/upload/:schemeId" element={<UploadVerifyPage />} />
        <Route path="/result" element={<ResultPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;

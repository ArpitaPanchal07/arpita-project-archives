
import { useEffect, useState } from "react";
import axios from "axios";

function Officer() {
  const [transfers, setTransfers] = useState([]);

  useEffect(() => {
    axios.get("/api/transfers", {
      headers: { Authorization: localStorage.getItem("token") }
    })
    .then(res => setTransfers(res.data));
  }, []);

  const updateStatus = async (id, status) => {
    await axios.put(`/api/transfers/${id}`, { status }, {
      headers: { Authorization: localStorage.getItem("token") }
    });

    alert("Updated");
    window.location.reload();
  };

  return (
    <div>
      <h2>Transfer Requests</h2>
      {transfers.map(t => (
        <div key={t._id}>
          <p>Land: {t.land._id}</p>
          <p>Status: {t.status}</p>
          <button onClick={() => updateStatus(t._id, "Approved")}>Approve</button>
          <button onClick={() => updateStatus(t._id, "Rejected")}>Reject</button>
        </div>
      ))}
    </div>
  );
}

export default Officer;
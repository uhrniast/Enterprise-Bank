import { PageHeader } from "../../components/common/UI";
import { reportsAPI, downloadBlob } from "../../utils/api";

export default function Reports() {

  const downloadCustomers = async () => {
    const blob = await reportsAPI.customers({ fmt: "pdf" });
    downloadBlob(blob, "Customers_Report.pdf");
  };

  const downloadTransactions = async () => {
    const blob = await reportsAPI.transactions({ fmt: "pdf" });
    downloadBlob(blob, "Transactions_Report.pdf");
  };

  const downloadLoans = async () => {
    const blob = await reportsAPI.loans({ fmt: "pdf" });
    downloadBlob(blob, "Loans_Report.pdf");
  };

  return (
    <div className="animate-fade-in">
      <PageHeader title="Reports" />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

        <div className="card p-6 text-center">
          <h2 className="text-lg font-bold mb-4">Customer Report</h2>

          <button
            className="btn-primary w-full"
            onClick={downloadCustomers}
          >
            Download PDF
          </button>
        </div>

        <div className="card p-6 text-center">
          <h2 className="text-lg font-bold mb-4">Transaction Report</h2>

          <button
            className="btn-primary w-full"
            onClick={downloadTransactions}
          >
            Download PDF
          </button>
        </div>

        <div className="card p-6 text-center">
          <h2 className="text-lg font-bold mb-4">Loan Report</h2>

          <button
            className="btn-primary w-full"
            onClick={downloadLoans}
          >
            Download PDF
          </button>
        </div>

      </div>
    </div>
  );
}
import { useQuery } from "react-query";
import * as API from "../../utils/api";
import {
  PageHeader,
  DataTable,
  Badge,
  formatDate,
} from "../../components/common/UI";

export default function Cards() {

  const { data, isLoading } = useQuery(
    "cards",
    API.cardsAPI.getAll
  );

  const cards = data?.data || [];

  const columns = [
    {
      key: "CARD_ID",
      label: "Card ID",
    },
    {
      key: "holder_name",
      label: "Holder",
    },
    {
      key: "ACNO",
      label: "Account",
    },
    {
      key: "CARD_TYPE",
      label: "Type",
    },
    {
      key: "CARD_VARIANT",
      label: "Variant",
    },
    {
      key: "CARD_NUMBER_MASK",
      label: "Card Number",
    },
    {
      key: "EXPIRY_DATE",
      label: "Expiry",
      render: row => formatDate(row.EXPIRY_DATE),
    },
    {
      key: "STATUS",
      label: "Status",
      render: row => <Badge status={row.STATUS} />,
    },
  ];

  return (
    <div className="animate-fade-in">

      <PageHeader
        title="Cards"
        subtitle="Manage Debit and Credit Cards"
      />

      <div className="card p-5">

        <DataTable
          loading={isLoading}
          rows={cards}
          columns={columns}
          keyField="CARD_ID"
          emptyTitle="No Cards Found"
          emptyDesc="No cards available."
        />

      </div>

    </div>
  );
}
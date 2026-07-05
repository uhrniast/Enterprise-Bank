import { useState } from "react";
import { useQuery } from "react-query";
import { PageHeader } from "../../components/common/UI";
import { settingsAPI } from "../../utils/api";

export default function Settings() {

  const { data, isLoading, refetch } = useQuery(
    ["settings"],
    () => settingsAPI.getAll()
  );

  const settings = data?.data || {};

  const [saving, setSaving] = useState(false);

  const updateSetting = async (key, value) => {
    setSaving(true);

    try {
      await settingsAPI.update(key, {
        value
      });

      refetch();
      alert("Setting Updated");
    } catch (e) {
      alert("Update Failed");
    }

    setSaving(false);
  };

  const createBackup = async () => {
    try {
      await settingsAPI.backup();
      alert("Database Backup Created");
    } catch {
      alert("Backup Failed");
    }
  };

  const restoreBackup = async () => {

    const file = prompt("Enter Backup Filename");

    if (!file) return;

    try {
      await settingsAPI.restore({
        filename: file
      });

      alert("Database Restored");
    } catch {
      alert("Restore Failed");
    }

  };

  return (
    <div className="animate-fade-in">

      <PageHeader title="System Settings" />

      <div className="flex gap-3 mb-6">

        <button
          className="btn-primary"
          onClick={createBackup}
        >
          Backup Database
        </button>

        <button
          className="btn-danger"
          onClick={restoreBackup}
        >
          Restore Database
        </button>

      </div>

      {isLoading && (
        <div className="card p-5">
          Loading...
        </div>
      )}

      {!isLoading &&
        Object.keys(settings).map(category => (

          <div
            key={category}
            className="card p-5 mb-6"
          >

            <h2 className="text-lg font-bold mb-4 capitalize">
              {category}
            </h2>

            <table className="table w-full">

              <thead>
                <tr>
                  <th>Key</th>
                  <th>Value</th>
                  <th>Description</th>
                  <th></th>
                </tr>
              </thead>

              <tbody>

                {settings[category].map(item => (

                  <SettingRow
                    key={item.SETTING_KEY}
                    item={item}
                    updateSetting={updateSetting}
                    saving={saving}
                  />

                ))}

              </tbody>

            </table>

          </div>

        ))}

    </div>
  );

}

function SettingRow({ item, updateSetting, saving }) {

  const [value, setValue] = useState(item.SETTING_VALUE);

  return (

    <tr>

      <td>{item.SETTING_KEY}</td>

      <td width="250">

        <input
          className="input w-full"
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />

      </td>

      <td>{item.DESCRIPTION}</td>

      <td>

        <button
          className="btn-primary"
          disabled={saving}
          onClick={() =>
            updateSetting(
              item.SETTING_KEY,
              value
            )
          }
        >
          Save
        </button>``

      </td>

    </tr>

  );

}
import { sql, type UpdateQueryResponse } from '@forge/sql';
import type { AppConfigStore } from '../domain/ports';

export const HR_GROUP_KEY = 'hr-group';

const SELECT_VALUE = `SELECT config_value FROM app_config WHERE config_key = ? LIMIT 1`;
const UPDATE_VALUE = `UPDATE app_config SET config_value = ? WHERE config_key = ?`;
const INSERT_VALUE = `INSERT INTO app_config (config_key, config_value) VALUES (?, ?)`;

interface ConfigRow {
  readonly config_value: string;
}

export const sqlAppConfigStore: AppConfigStore = {
  async getHrGroup(): Promise<string | undefined> {
    const result = await sql.prepare<ConfigRow>(SELECT_VALUE).bindParams(HR_GROUP_KEY).execute();
    return result.rows[0]?.config_value;
  },

  async setHrGroup(group: string): Promise<void> {
    const update = await sql
      .prepare<UpdateQueryResponse>(UPDATE_VALUE)
      .bindParams(group, HR_GROUP_KEY)
      .execute();
    if (update.rows.affectedRows === 0) {
      await sql.prepare<UpdateQueryResponse>(INSERT_VALUE).bindParams(HR_GROUP_KEY, group).execute();
    }
  },
};

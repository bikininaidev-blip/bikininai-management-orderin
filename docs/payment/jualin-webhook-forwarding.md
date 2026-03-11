# Jualin -> Orderin Payout Webhook Forwarding

Dokumen ini menjelaskan cara forwarding webhook payout Xendit dari project Jualin (centralized payment) ke project Orderin.

## Endpoint Tujuan (Orderin)

- Method: `POST`
- URL: `https://<ORDERIN_CLOUD_RUN_URL>/webhooks/xendit/payouts`
- Header wajib:
  - `Content-Type: application/json`
  - `x-jualin-secret: <JUALIN_FORWARD_SHARED_SECRET>`

## Secret Yang Harus Sama

- Di Orderin (Cloud Run): `JUALIN_FORWARD_SHARED_SECRET`
- Di Jualin (forwarder): nilai yang sama, dikirim via header `x-jualin-secret`

Gunakan nilai random minimal 32 karakter.

## Payload Forwarding

Orderin menerima payload webhook mentah dari Xendit. Jualin cukup forward body apa adanya (tanpa mengubah field), contoh field yang dipakai Orderin:

- `reference_id`
- `id` (payout id)
- `status`
- `event` / `event_name`
- `failure_message` / `error_message` (jika ada)

Jika bentuk payload berada di nested `data`, Orderin juga mendukung.

## Contoh Forwarder (Node/Express di Jualin)

```js
app.post('/xendit/payout-webhooks', async (req, res) => {
  // 1) Validasi signature/token webhook Xendit di Jualin sesuai standar Anda
  // 2) Simpan log internal Jualin

  try {
    await axios.post(process.env.ORDERIN_PAYOUT_WEBHOOK_URL, req.body, {
      timeout: 15000,
      headers: {
        'Content-Type': 'application/json',
        'x-jualin-secret': process.env.JUALIN_FORWARD_SHARED_SECRET,
      },
    });
  } catch (err) {
    // Opsional: retry queue / dead-letter
    console.error('[jualin-forward] failed:', err?.message || err);
  }

  // Balas 200 ke Xendit agar tidak dianggap gagal
  return res.status(200).json({ ok: true });
});
```

## Respons dari Orderin

Orderin akan membalas JSON:

- `{ ok: true, ... }` bila webhook berhasil diproses.
- `401` jika secret forwarding salah/tidak ada.
- `500` jika proses internal gagal.

## Efek di Orderin Setelah Webhook

- Update status `disbursement_requests` (`succeeded` / `failed` / `reversed` / lainnya).
- Simpan log di `disbursement_webhook_logs` + `disbursement_request_logs`.
- Jika `succeeded`, Orderin akan update order terkait:
  - `is_disbursed = true`
  - `disbursement_id = <reference_id>`
  - `disbursed_at = <timestamp>`

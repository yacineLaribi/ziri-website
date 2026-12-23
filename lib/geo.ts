"use client"

import { useEffect, useState } from "react"

// Static Algeria geodata (69 wilayas, 1,541 communes) served by jsDelivr, no backend load.
const GEO_URL = "https://cdn.jsdelivr.net/npm/geoalgeria@2.7.0/data/ecommerce/communes.json"

interface GeoCommune {
  commune_name_fr: string
  wilaya_code: number
}

let request: Promise<GeoCommune[]> | null = null

function load() {
  request ??= fetch(GEO_URL)
    .then((res) => {
      if (!res.ok) throw new Error("geo")
      return res.json() as Promise<GeoCommune[]>
    })
    .catch((err) => {
      request = null
      throw err
    })
  return request
}

/** Communes of one wilaya. `failed` lets the form fall back to typing the name. */
export function useCommunes(wilayaCode: string) {
  const [all, setAll] = useState<GeoCommune[]>([])
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    load().then(setAll, () => setFailed(true))
  }, [])

  const names = all
    .filter((c) => String(c.wilaya_code) === wilayaCode)
    .map((c) => c.commune_name_fr)
    .sort((a, b) => a.localeCompare(b, "fr"))

  return { communes: [...new Set(names)], loading: !all.length && !failed, failed }
}

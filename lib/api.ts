export interface ApiVitalsData {
  heart_rate?: number
  respiratory_rate?: number
  body_temperature?: number
  emotion_score?: string
  comfort_level?: string
  activity_level?: string
  timestamp?: string
}

export interface ApiMovementData {
  baby_location_x?: number
  baby_location_y?: number
  baby_posture?: string
  neck_orientation_angle?: number
  robot_location_x?: number
  robot_location_y?: number
  robot_status?: string
  in_safe_zone?: boolean
  timestamp?: string
}

export interface ApiAudioVisualData {
  cry_detected?: boolean
  cry_type?: string
  cry_duration?: number
  dangerous_object_detected?: boolean
  object_type?: string
  audio_level?: number
  timestamp?: string
}

export interface ApiDeviceData {
  battery_level?: number
  cpu_temperature?: number
  network_status?: string
  uptime_seconds?: number
  cpu_usage?: number
  memory_usage?: number
  storage_usage?: number
  timestamp?: string
}

export interface ApiAlertData {
  alert_type?: string
  severity?: "low" | "medium" | "high"
  message?: string
  baby_outside_safe_zone?: boolean
  resolved?: boolean
  timestamp?: string
}

export interface CareBotData {
  vitals?: ApiVitalsData
  movement?: ApiMovementData
  audioVisual?: ApiAudioVisualData
  device?: ApiDeviceData
  alerts?: ApiAlertData[]
}

export interface ApiResponse {
  success: boolean
  data: CareBotData
  timestamp: string
  source: "external_api" | "mock_fallback"
  message?: string
  apiError?: string
  error?: string
}

// Test the API connection
export async function testApiConnection(): Promise<any> {
  try {
    const response = await fetch("/api/carebot-data?test=true", {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    })

    if (!response.ok) {
      throw new Error(`Test request failed: ${response.status}`)
    }

    const result = await response.json()
    return result
  } catch (error) {
    console.error("API test failed:", error)
    return { success: false, error: error instanceof Error ? error.message : "Unknown error" }
  }
}

// Fetch CareBot data with enhanced error handling
export async function fetchCareBotData(): Promise<{ data: CareBotData | null; info: any }> {
  try {
    const response = await fetch("/api/carebot-data", {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(12000), // 12 second timeout
    })

    if (!response.ok) {
      throw new Error(`API request failed: ${response.status} ${response.statusText}`)
    }

    const result: ApiResponse = await response.json()

    if (!result.success) {
      throw new Error(result.error || "API returned unsuccessful response")
    }

    console.log("Fetched data from API:", {
      source: result.source,
      timestamp: result.timestamp,
      hasData: !!result.data,
      message: result.message,
      apiError: result.apiError,
    })

    return {
      data: result.data,
      info: {
        source: result.source,
        timestamp: result.timestamp,
        message: result.message,
        apiError: result.apiError,
        isLiveData: result.source === "external_api",
      },
    }
  } catch (error) {
    console.error("Error fetching CareBot data:", error)
    return {
      data: null,
      info: {
        error: error instanceof Error ? error.message : "Unknown error",
        source: "error",
        isLiveData: false,
      },
    }
  }
}

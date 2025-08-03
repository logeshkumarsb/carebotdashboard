import { NextResponse } from "next/server"

const EXTERNAL_API_ENDPOINT = "https://1ylh6scw41.execute-api.us-east-1.amazonaws.com/default/dummyfunction"

interface ExternalApiResponse {
  [key: string]: any
}

// Transform external API data to our expected format
function transformApiData(externalData: ExternalApiResponse) {
  console.log("=== Raw API Response ===")
  console.log("Type:", typeof externalData)
  console.log("Data:", JSON.stringify(externalData, null, 2))

  const transformedData: any = {
    vitals: {},
    movement: {},
    audioVisual: {},
    device: {},
    alerts: [],
  }

  // Handle different possible response formats
  let data = externalData

  // If the response is wrapped in a body field (common with Lambda proxy integration)
  if (externalData.body) {
    try {
      data = typeof externalData.body === "string" ? JSON.parse(externalData.body) : externalData.body
      console.log("Parsed body data:", data)
    } catch (e) {
      console.log("Failed to parse body, using raw body:", externalData.body)
      data = externalData.body
    }
  }

  // If the response has a data field
  if (data.data) {
    data = data.data
    console.log("Using nested data field:", data)
  }

  // Handle array responses (if your API returns an array)
  if (Array.isArray(data) && data.length > 0) {
    data = data[0] // Use the first item
    console.log("Using first array item:", data)
  }

  // Extract vitals data with multiple possible field names
  const vitalFields = {
    heart_rate: ["heart_rate", "heartRate", "hr", "pulse"],
    respiratory_rate: ["respiratory_rate", "respiratoryRate", "rr", "breathing_rate"],
    body_temperature: ["body_temperature", "bodyTemperature", "temperature", "temp"],
    emotion_score: ["emotion_score", "emotionScore", "emotion", "mood"],
  }

  Object.entries(vitalFields).forEach(([key, possibleFields]) => {
    for (const field of possibleFields) {
      if (data[field] !== undefined) {
        transformedData.vitals[key] = data[field]
        console.log(`Found ${key}: ${data[field]} (from field: ${field})`)
        break
      }
    }
  })

  // Extract movement data
  const movementFields = {
    baby_location_x: ["baby_location_x", "babyLocationX", "baby_x", "x_position"],
    baby_location_y: ["baby_location_y", "babyLocationY", "baby_y", "y_position"],
    baby_posture: ["baby_posture", "babyPosture", "posture", "position"],
    neck_orientation_angle: ["neck_orientation_angle", "neckAngle", "neck_angle"],
    robot_location_x: ["robot_location_x", "robotLocationX", "robot_x"],
    robot_location_y: ["robot_location_y", "robotLocationY", "robot_y"],
    robot_status: ["robot_status", "robotStatus", "status"],
    in_safe_zone: ["in_safe_zone", "inSafeZone", "safe_zone", "is_safe"],
  }

  Object.entries(movementFields).forEach(([key, possibleFields]) => {
    for (const field of possibleFields) {
      if (data[field] !== undefined) {
        transformedData.movement[key] = data[field]
        console.log(`Found ${key}: ${data[field]} (from field: ${field})`)
        break
      }
    }
  })

  // Extract audio/visual data
  const audioVisualFields = {
    cry_detected: ["cry_detected", "cryDetected", "crying", "is_crying"],
    cry_type: ["cry_type", "cryType", "cry_category"],
    cry_duration: ["cry_duration", "cryDuration", "duration"],
    dangerous_object_detected: ["dangerous_object_detected", "dangerousObject", "object_detected"],
    object_type: ["object_type", "objectType", "detected_object"],
    audio_level: ["audio_level", "audioLevel", "volume", "sound_level"],
  }

  Object.entries(audioVisualFields).forEach(([key, possibleFields]) => {
    for (const field of possibleFields) {
      if (data[field] !== undefined) {
        transformedData.audioVisual[key] = data[field]
        console.log(`Found ${key}: ${data[field]} (from field: ${field})`)
        break
      }
    }
  })

  // Extract device data
  const deviceFields = {
    battery_level: ["battery_level", "batteryLevel", "battery", "power_level"],
    cpu_temperature: ["cpu_temperature", "cpuTemperature", "cpu_temp", "temperature"],
    network_status: ["network_status", "networkStatus", "connection_status", "online"],
    uptime_seconds: ["uptime_seconds", "uptimeSeconds", "uptime"],
  }

  Object.entries(deviceFields).forEach(([key, possibleFields]) => {
    for (const field of possibleFields) {
      if (data[field] !== undefined) {
        transformedData.device[key] = data[field]
        console.log(`Found ${key}: ${data[field]} (from field: ${field})`)
        break
      }
    }
  })

  // Handle alerts - could be in various formats
  if (data.alerts && Array.isArray(data.alerts)) {
    transformedData.alerts = data.alerts
  } else if (data.alert_type || data.alertType) {
    transformedData.alerts = [
      {
        alert_type: data.alert_type || data.alertType,
        severity: data.severity || data.alert_severity || "medium",
        message: data.message || data.alert_message || "Alert detected",
        timestamp: data.timestamp || data.alert_timestamp || new Date().toISOString(),
      },
    ]
  }

  console.log("=== Transformed Data ===")
  console.log(JSON.stringify(transformedData, null, 2))

  return transformedData
}

// Enhanced mock data generator
function getMockData() {
  const now = new Date()
  return {
    vitals: {
      heart_rate: 115 + Math.floor(Math.random() * 15),
      respiratory_rate: 28 + Math.floor(Math.random() * 8),
      body_temperature: 36.6 + Math.random() * 0.6,
      emotion_score: ["Calm", "Happy", "Sleepy", "Distressed"][Math.floor(Math.random() * 4)],
      comfort_level: "High",
      activity_level: "Low",
    },
    movement: {
      baby_location_x: 140 + Math.random() * 40,
      baby_location_y: 90 + Math.random() * 40,
      baby_posture: ["Sleeping", "Sitting", "Face Down"][Math.floor(Math.random() * 3)],
      neck_orientation_angle: Math.floor(Math.random() * 30) - 15,
      robot_location_x: 180 + Math.random() * 40,
      robot_location_y: 130 + Math.random() * 40,
      robot_status: ["Following baby", "Docked", "Idle"][Math.floor(Math.random() * 3)],
      in_safe_zone: Math.random() > 0.2,
    },
    audioVisual: {
      cry_detected: Math.random() < 0.15,
      cry_type: Math.random() < 0.15 ? ["Hungry", "Discomfort", "Sleepy", "Pain"][Math.floor(Math.random() * 4)] : null,
      audio_level: Math.floor(Math.random() * 60) + 20,
      dangerous_object_detected: Math.random() < 0.05,
      object_type: Math.random() < 0.05 ? "Small Object" : null,
    },
    device: {
      battery_level: 70 + Math.floor(Math.random() * 25),
      cpu_temperature: 42 + Math.random() * 15,
      network_status: Math.random() > 0.1 ? "Online" : "Offline",
      uptime_seconds: Math.floor(Date.now() / 1000) - Math.floor(Math.random() * 86400),
      cpu_usage: 20 + Math.floor(Math.random() * 40),
      memory_usage: 50 + Math.floor(Math.random() * 30),
      storage_usage: 35 + Math.floor(Math.random() * 25),
    },
    alerts:
      Math.random() < 0.3
        ? [
            {
              alert_type: ["Cry Alert", "Movement Alert", "Safety Alert", "Vitals Alert"][
                Math.floor(Math.random() * 4)
              ],
              severity: ["low", "medium", "high"][Math.floor(Math.random() * 3)],
              message: [
                "Baby crying detected",
                "Unusual movement pattern",
                "Baby approaching unsafe area",
                "Heart rate slightly elevated",
              ][Math.floor(Math.random() * 4)],
              timestamp: now.toISOString(),
              resolved: false,
            },
          ]
        : [],
  }
}

// Handle CORS preflight requests
export async function OPTIONS(request: Request) {
  return new NextResponse(null, {
    status: 200,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Requested-With",
      "Access-Control-Max-Age": "86400",
    },
  })
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const testMode = searchParams.get("test") === "true"
  const rawMode = searchParams.get("raw") === "true"

  // Add CORS headers to all responses
  const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Requested-With",
  }

  try {
    console.log("=== CareBot API Request Started ===")
    console.log("External API Endpoint:", EXTERNAL_API_ENDPOINT)
    console.log("Request Time:", new Date().toISOString())
    console.log("Test Mode:", testMode)
    console.log("Raw Mode:", rawMode)

    // Check if we're in a restricted environment
    if (typeof window !== "undefined" || process.env.VERCEL_ENV === "preview") {
      console.log("Detected restricted environment, using mock data")
      return NextResponse.json(
        {
          success: true,
          data: getMockData(),
          timestamp: new Date().toISOString(),
          source: "mock_fallback",
          message: "Using mock data due to environment restrictions",
        },
        { headers: corsHeaders },
      )
    }

    // Multiple fetch attempts with different configurations
    const fetchConfigs = [
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "User-Agent": "CareBot-Dashboard/1.0",
        },
        signal: AbortSignal.timeout(10000),
      },
      {
        method: "GET",
        headers: {
          Accept: "*/*",
        },
        signal: AbortSignal.timeout(8000),
      },
      {
        method: "GET",
        signal: AbortSignal.timeout(5000),
      },
    ]

    let response
    let lastError

    for (let i = 0; i < fetchConfigs.length; i++) {
      try {
        console.log(`Attempt ${i + 1}: Trying fetch with config:`, fetchConfigs[i])
        response = await fetch(EXTERNAL_API_ENDPOINT, fetchConfigs[i])
        console.log(`Attempt ${i + 1}: Success! Status:`, response.status)
        break
      } catch (fetchError) {
        lastError = fetchError
        console.log(`Attempt ${i + 1}: Failed:`, fetchError)
        if (i < fetchConfigs.length - 1) {
          console.log(`Retrying with next configuration...`)
          await new Promise((resolve) => setTimeout(resolve, 1000)) // Wait 1 second before retry
        }
      }
    }

    if (!response) {
      throw lastError || new Error("All fetch attempts failed")
    }

    console.log("=== API Response Info ===")
    console.log("Status:", response.status)
    console.log("Status Text:", response.statusText)
    console.log("Headers:", Object.fromEntries(response.headers.entries()))

    if (!response.ok) {
      const errorText = await response.text()
      console.error("API Error Response:", errorText)

      // Return mock data for non-critical errors
      return NextResponse.json(
        {
          success: true,
          data: getMockData(),
          timestamp: new Date().toISOString(),
          source: "mock_fallback",
          message: `API returned ${response.status}, using mock data`,
          apiError: `HTTP ${response.status}: ${errorText}`,
        },
        { headers: corsHeaders },
      )
    }

    // Get the response text first to handle different content types
    const responseText = await response.text()
    console.log("=== Raw Response Text ===")
    console.log("Length:", responseText.length)
    console.log("First 500 chars:", responseText.substring(0, 500))

    let rawData
    try {
      rawData = JSON.parse(responseText)
      console.log("Successfully parsed JSON response")
    } catch (parseError) {
      console.error("Failed to parse JSON:", parseError)
      console.log("Response is not valid JSON, treating as text")

      // If it's not JSON, return mock data with the raw response for debugging
      return NextResponse.json(
        {
          success: true,
          data: getMockData(),
          timestamp: new Date().toISOString(),
          source: "mock_fallback",
          message: "API returned non-JSON response, using mock data",
          rawResponse: responseText.substring(0, 1000), // First 1000 chars for debugging
        },
        { headers: corsHeaders },
      )
    }

    // If raw mode is requested, return the raw data for debugging
    if (rawMode) {
      return NextResponse.json(
        {
          success: true,
          rawData: rawData,
          responseText: responseText,
          timestamp: new Date().toISOString(),
          source: "external_api_raw",
        },
        { headers: corsHeaders },
      )
    }

    // Transform the data
    const transformedData = transformApiData(rawData)

    // Check if we got any meaningful data
    const hasData = Object.values(transformedData).some(
      (section) => typeof section === "object" && section !== null && Object.keys(section).length > 0,
    )

    if (!hasData) {
      console.log("No meaningful data found in API response, using mock data")
      return NextResponse.json(
        {
          success: true,
          data: getMockData(),
          timestamp: new Date().toISOString(),
          source: "mock_fallback",
          message: "API response contained no recognizable data fields",
          originalResponse: rawData,
        },
        { headers: corsHeaders },
      )
    }

    // Return successful response with real data
    return NextResponse.json(
      {
        success: true,
        data: transformedData,
        timestamp: new Date().toISOString(),
        source: "external_api",
        originalResponse: testMode ? rawData : undefined, // Include original response in test mode
      },
      { headers: corsHeaders },
    )
  } catch (error) {
    console.error("=== API Request Failed ===")
    console.error("Error:", error)
    console.error("Error Type:", error?.constructor?.name)
    console.error("Stack:", error instanceof Error ? error.stack : "No stack trace")

    // Provide detailed error information for debugging
    const errorInfo = {
      message: error instanceof Error ? error.message : "Unknown error occurred",
      type: error?.constructor?.name || "UnknownError",
      code: error?.code || "UNKNOWN",
      cause: error?.cause?.toString() || null,
    }

    // Return mock data as fallback with detailed error info
    return NextResponse.json(
      {
        success: true,
        data: getMockData(),
        timestamp: new Date().toISOString(),
        source: "mock_fallback",
        error: errorInfo.message,
        errorType: errorInfo.type,
        errorCode: errorInfo.code,
        errorCause: errorInfo.cause,
        message: "Using simulated data due to network connectivity issue",
        debugInfo: {
          endpoint: EXTERNAL_API_ENDPOINT,
          userAgent: "CareBot-Dashboard/1.0",
          timestamp: new Date().toISOString(),
          environment: process.env.VERCEL_ENV || "development",
        },
      },
      { headers: corsHeaders },
    )
  }
}

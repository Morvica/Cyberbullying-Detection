
import os

import psycopg2
from psycopg2.extras import RealDictCursor
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from inference import analyze_tweet

load_dotenv()

app = FastAPI(title="Cyberbullying Detection API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def get_connection():
    return psycopg2.connect(
        host=os.getenv("DB_HOST", "localhost"),
        port=os.getenv("DB_PORT", "5432"),
        dbname=os.getenv("DB_NAME", "cyberbullying_db"),
        user=os.getenv("DB_USER", "postgres"),
        password=os.getenv("DB_PASSWORD"),
        connect_timeout=5,
    )


@app.get("/")
def home():
    return {"message": "Cyberbullying Detection API is running"}


@app.get("/api/health")
def health():
    try:
        with get_connection() as conn:
            with conn.cursor() as cur:
                cur.execute("SELECT COUNT(*) FROM public.tweet_analytics")
                total = cur.fetchone()[0]

        return {
            "status": "connected",
            "database": "cyberbullying_db",
            "total_tweets": total,
        }

    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Database connection failed. Check backend configuration.",
        )


@app.get("/api/dashboard")
def dashboard():
    try:
        with get_connection() as conn:
            with conn.cursor(
                cursor_factory=RealDictCursor
            ) as cur:
                cur.execute("""
                    SELECT
                        COUNT(*) AS total_tweets,
                        COUNT(*) FILTER (
                            WHERE actual_category
                                IS DISTINCT FROM predicted_category
                        ) AS prediction_mismatches,
                        ROUND(AVG(toxicity_percent)::numeric, 2)
                            AS average_toxicity
                    FROM public.tweet_analytics
                """)
                summary = cur.fetchone()

                cur.execute("""
                    SELECT
                        actual_category AS category,
                        COUNT(*) AS count
                    FROM public.tweet_analytics
                    GROUP BY actual_category
                    ORDER BY count DESC
                """)
                categories = cur.fetchall()

        return {
            "summary": summary,
            "categories": categories,
        }

    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Could not retrieve dashboard data.",
        )


class PredictionRequest(BaseModel):
    text: str


@app.post("/api/predict")
def predict_tweet(request: PredictionRequest):
    text = request.text.strip()

    if not text:
        raise HTTPException(
            status_code=400,
            detail="Please enter some text to analyze.",
        )

    if len(text) > 10000:
        raise HTTPException(
            status_code=400,
            detail="Text must be 10,000 characters or fewer.",
        )

    try:
        result = analyze_tweet(text)

        if "error" in result:
            raise HTTPException(
                status_code=400,
                detail=result["error"],
            )

        return result

    except HTTPException:
        raise
    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Prediction failed. Check the backend terminal.",
        )


@app.get("/api/analytics")
def get_analytics():
    try:
        with get_connection() as conn:
            with conn.cursor(
                cursor_factory=RealDictCursor
            ) as cur:
                cur.execute("""
                    SELECT
                        COALESCE(actual_category, 'Unknown') AS category,
                        COUNT(*) AS count,
                        ROUND(
                            AVG(toxicity_percent)::numeric, 2
                        ) AS average_toxicity
                    FROM public.tweet_analytics
                    GROUP BY actual_category
                    ORDER BY count DESC
                """)
                categories = cur.fetchall()

                cur.execute("""
                    SELECT
                        COALESCE(severity_band, 'Unknown') AS severity,
                        COUNT(*) AS count,
                        ROUND(
                            AVG(toxicity_percent)::numeric, 2
                        ) AS average_toxicity
                    FROM public.tweet_analytics
                    GROUP BY severity_band
                    ORDER BY count DESC
                """)
                severity = cur.fetchall()

                cur.execute("""
                    SELECT
                        COALESCE(sentiment, 'Unknown') AS sentiment,
                        COUNT(*) AS count
                    FROM public.tweet_analytics
                    GROUP BY sentiment
                    ORDER BY count DESC
                """)
                sentiments = cur.fetchall()

                cur.execute("""
                    SELECT
                        COUNT(*) AS total_records,
                        ROUND(
                            AVG(toxicity_percent)::numeric, 2
                        ) AS average_toxicity,
                        ROUND(
                            AVG(sentiment_polarity)::numeric, 3
                        ) AS average_sentiment_polarity
                    FROM public.tweet_analytics
                """)
                summary = cur.fetchone()

        return {
            "summary": summary,
            "categories": categories,
            "severity": severity,
            "sentiments": sentiments,
        }

    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Could not retrieve analytics data.",
        )


@app.get("/api/simulation/batches")
def get_simulation_batches():
    try:
        with get_connection() as conn:
            with conn.cursor(
                cursor_factory=RealDictCursor
            ) as cur:
                cur.execute("""
                    SELECT
                        simulation_batch AS batch_id,
                        COUNT(*) AS total_records,
                        MIN(simulation_order) AS first_order,
                        MAX(simulation_order) AS last_order
                    FROM public.tweet_analytics
                    WHERE simulation_batch IS NOT NULL
                    GROUP BY simulation_batch
                    ORDER BY simulation_batch
                """)
                batches = cur.fetchall()

        return {"batches": batches}

    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Could not retrieve simulation batches.",
        )


@app.get("/api/simulation/batches/{batch_id}")
def get_simulation_batch(batch_id: int):
    try:
        with get_connection() as conn:
            with conn.cursor(
                cursor_factory=RealDictCursor
            ) as cur:
                cur.execute("""
                    SELECT
                        tweet_id,
                        tweet_text,
                        actual_category,
                        predicted_category,
                        prediction_confidence,
                        toxicity_percent,
                        severity_band,
                        sentiment,
                        simulation_order,
                        simulation_batch
                    FROM public.tweet_analytics
                    WHERE simulation_batch = %s
                    ORDER BY simulation_order ASC NULLS LAST, tweet_id
                """, (batch_id,))

                records = cur.fetchall()

        return {
            "batch_id": batch_id,
            "total_records": len(records),
            "records": records,
        }

    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Could not retrieve this simulation batch.",
        )

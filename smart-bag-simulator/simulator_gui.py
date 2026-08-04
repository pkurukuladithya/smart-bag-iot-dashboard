import os
import random
import threading
import time
import tkinter as tk
from tkinter import ttk, messagebox
from datetime import datetime, timezone

from dotenv import load_dotenv
from supabase import create_client


# ============================================================
# Load Supabase Config
# ============================================================

load_dotenv()
load_dotenv(os.path.join(os.path.dirname(__file__), "..", "smart-bag-iot-dashboard", ".env"))

SUPABASE_URL = os.getenv("SUPABASE_URL")
SIMULATOR_AUTH_EMAIL = os.getenv("SIMULATOR_AUTH_EMAIL")
SIMULATOR_AUTH_PASSWORD = os.getenv("SIMULATOR_AUTH_PASSWORD")
SUPABASE_PUBLIC_KEY = os.getenv("SUPABASE_ANON_KEY") or os.getenv("VITE_SUPABASE_ANON_KEY")
SUPABASE_ADMIN_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY") or os.getenv("SUPABASE_SECRET_KEY")
SUPABASE_KEY = SUPABASE_PUBLIC_KEY if SIMULATOR_AUTH_EMAIL and SIMULATOR_AUTH_PASSWORD else (SUPABASE_ADMIN_KEY or SUPABASE_PUBLIC_KEY)
DEFAULT_BAG_ID = os.getenv("BAG_ID", "")

if not SUPABASE_URL or not SUPABASE_KEY:
    raise ValueError(
        "Missing .env values. Please set SUPABASE_URL and either "
        "SUPABASE_SERVICE_ROLE_KEY, SUPABASE_SECRET_KEY, or SUPABASE_ANON_KEY."
    )

supabase = create_client(SUPABASE_URL, SUPABASE_KEY)


def authenticate_simulator_if_configured():
    """Use normal Supabase auth when the simulator is configured with an anon key."""
    if not SIMULATOR_AUTH_EMAIL or not SIMULATOR_AUTH_PASSWORD:
        return None

    return supabase.auth.sign_in_with_password(
        {
            "email": SIMULATOR_AUTH_EMAIL,
            "password": SIMULATOR_AUTH_PASSWORD,
        }
    )


# ============================================================
# Smart Bag Simulator GUI
# ============================================================

class SmartBagSimulator:
    def __init__(self, root):
        self.root = root
        self.root.title("Smart Bag Hardware Simulator")
        self.root.geometry("980x760")
        self.root.resizable(False, False)

        self.auto_running = False
        self.auto_thread = None
        self.device_online = False

        self.create_ui()
        self.authenticate()

        # Auto offline when GUI window closes normally
        self.root.protocol("WM_DELETE_WINDOW", self.on_close)

    # ------------------------------------------------------------
    # UI
    # ------------------------------------------------------------

    def create_ui(self):
        title = tk.Label(
            self.root,
            text="Smart Bag Hardware Simulator",
            font=("Arial", 24, "bold"),
        )
        title.pack(pady=12)

        subtitle = tk.Label(
            self.root,
            text="Python GUI acting as fake smart bag hardware node",
            font=("Arial", 11),
            fg="gray",
        )
        subtitle.pack()

        # Device online/offline control
        status_frame = tk.Frame(self.root)
        status_frame.pack(pady=12)

        self.device_status_label = tk.Label(
            status_frame,
            text="DEVICE OFFLINE",
            font=("Arial", 14, "bold"),
            fg="white",
            bg="#dc2626",
            width=22,
            padx=10,
            pady=8,
        )
        self.device_status_label.grid(row=0, column=0, padx=8)

        tk.Button(
            status_frame,
            text="Turn ON",
            command=self.turn_device_on,
            width=14,
            bg="#16a34a",
            fg="white",
            font=("Arial", 11, "bold"),
        ).grid(row=0, column=1, padx=8)

        tk.Button(
            status_frame,
            text="Turn OFF",
            command=self.turn_device_off,
            width=14,
            bg="#dc2626",
            fg="white",
            font=("Arial", 11, "bold"),
        ).grid(row=0, column=2, padx=8)

        # Main fields
        main_frame = tk.Frame(self.root)
        main_frame.pack(pady=10)

        tk.Label(main_frame, text="Device ID:", font=("Arial", 11)).grid(
            row=0, column=0, sticky="w", pady=8
        )
        self.device_id_var = tk.StringVar(value="BAG001_NODE")
        tk.Entry(main_frame, textvariable=self.device_id_var, width=55).grid(
            row=0, column=1, pady=8, sticky="w"
        )

        tk.Label(main_frame, text="Bag ID:", font=("Arial", 11)).grid(
            row=1, column=0, sticky="w", pady=8
        )
        self.bag_id_var = tk.StringVar(value=DEFAULT_BAG_ID)
        tk.Entry(main_frame, textvariable=self.bag_id_var, width=55).grid(
            row=1, column=1, pady=8, sticky="w"
        )

        tk.Button(
            main_frame,
            text="Check Bag ID",
            command=self.check_bag_id,
            width=14,
            bg="#334155",
            fg="white",
            font=("Arial", 10, "bold"),
        ).grid(row=1, column=2, padx=8)

        tk.Label(main_frame, text="Latitude:", font=("Arial", 11)).grid(
            row=2, column=0, sticky="w", pady=8
        )
        self.latitude_var = tk.DoubleVar(value=6.9271)
        tk.Entry(main_frame, textvariable=self.latitude_var, width=55).grid(
            row=2, column=1, pady=8, sticky="w"
        )

        tk.Label(main_frame, text="Longitude:", font=("Arial", 11)).grid(
            row=3, column=0, sticky="w", pady=8
        )
        self.longitude_var = tk.DoubleVar(value=79.8612)
        tk.Entry(main_frame, textvariable=self.longitude_var, width=55).grid(
            row=3, column=1, pady=8, sticky="w"
        )

        tk.Label(main_frame, text="Weight (kg):", font=("Arial", 11)).grid(
            row=4, column=0, sticky="w", pady=8
        )
        self.weight_var = tk.DoubleVar(value=4.5)
        self.weight_label = tk.Label(
            main_frame, text="4.50 kg", font=("Arial", 11, "bold")
        )
        self.weight_label.grid(row=4, column=2, padx=10)

        ttk.Scale(
            main_frame,
            from_=0,
            to=10,
            variable=self.weight_var,
            command=self.update_weight_label,
            length=320,
        ).grid(row=4, column=1, pady=8, sticky="w")

        tk.Label(main_frame, text="Battery (%):", font=("Arial", 11)).grid(
            row=5, column=0, sticky="w", pady=8
        )
        self.battery_var = tk.IntVar(value=85)
        self.battery_label = tk.Label(
            main_frame, text="85%", font=("Arial", 11, "bold")
        )
        self.battery_label.grid(row=5, column=2, padx=10)

        ttk.Scale(
            main_frame,
            from_=0,
            to=100,
            variable=self.battery_var,
            command=self.update_battery_label,
            length=320,
        ).grid(row=5, column=1, pady=8, sticky="w")

        self.is_worn_var = tk.BooleanVar(value=True)
        tk.Checkbutton(
            main_frame,
            text="Bag is worn",
            variable=self.is_worn_var,
            font=("Arial", 11),
        ).grid(row=6, column=1, sticky="w", pady=8)

        self.zip_closed_var = tk.BooleanVar(value=True)
        tk.Checkbutton(
            main_frame,
            text="Zip is closed",
            variable=self.zip_closed_var,
            font=("Arial", 11),
        ).grid(row=7, column=1, sticky="w", pady=8)

        self.random_gps_var = tk.BooleanVar(value=True)
        tk.Checkbutton(
            main_frame,
            text="Random GPS movement",
            variable=self.random_gps_var,
            font=("Arial", 11),
        ).grid(row=8, column=1, sticky="w", pady=8)

        tk.Label(main_frame, text="Auto send interval (sec):", font=("Arial", 11)).grid(
            row=9, column=0, sticky="w", pady=8
        )
        self.interval_var = tk.IntVar(value=5)
        tk.Entry(main_frame, textvariable=self.interval_var, width=55).grid(
            row=9, column=1, pady=8, sticky="w"
        )

        # Buttons
        button_frame = tk.Frame(self.root)
        button_frame.pack(pady=12)

        tk.Button(
            button_frame,
            text="Send Once",
            command=self.send_once,
            width=17,
            bg="#2563eb",
            fg="white",
            font=("Arial", 11, "bold"),
        ).grid(row=0, column=0, padx=8)

        tk.Button(
            button_frame,
            text="Start Auto Send",
            command=self.start_auto_send,
            width=17,
            bg="#16a34a",
            fg="white",
            font=("Arial", 11, "bold"),
        ).grid(row=0, column=1, padx=8)

        tk.Button(
            button_frame,
            text="Stop Auto Send",
            command=self.stop_auto_send,
            width=17,
            bg="#dc2626",
            fg="white",
            font=("Arial", 11, "bold"),
        ).grid(row=0, column=2, padx=8)

        tk.Button(
            button_frame,
            text="Randomize Data",
            command=self.randomize_data,
            width=17,
            bg="#f59e0b",
            fg="white",
            font=("Arial", 11, "bold"),
        ).grid(row=0, column=3, padx=8)

        # Log box
        self.status_text = tk.Text(self.root, height=16, width=115)
        self.status_text.pack(pady=15)

        self.log("Simulator ready.")
        self.log("Device is currently OFFLINE.")
        self.log("Copy Bag ID from React dashboard and paste it into Bag ID field.")
        self.log(f"Supabase URL: {SUPABASE_URL}")

        if DEFAULT_BAG_ID:
            self.log(f"Default Bag ID loaded from .env: {DEFAULT_BAG_ID}")
        else:
            self.log("No default BAG_ID found in .env. Paste Bag ID manually.")

    def authenticate(self):
        try:
            auth_response = authenticate_simulator_if_configured()
            if auth_response and auth_response.user:
                self.log(f"Simulator signed in as {auth_response.user.email}.")
            elif SIMULATOR_AUTH_EMAIL or SIMULATOR_AUTH_PASSWORD:
                self.log("Simulator auth credentials are incomplete; running without sign-in.")
            else:
                self.log("No simulator login configured. Service/secret key must allow writes.")
        except Exception as e:
            self.log(f"ERROR signing simulator in: {e}")
            messagebox.showerror("Supabase Auth Error", str(e))

    # ------------------------------------------------------------
    # Helpers
    # ------------------------------------------------------------

    def now_iso(self):
        return datetime.now(timezone.utc).isoformat()

    def get_device_id(self):
        return self.device_id_var.get().strip()

    def get_bag_id(self):
        return self.bag_id_var.get().strip()

    def validate_basic_fields(self):
        if not self.get_device_id():
            messagebox.showwarning("Missing Device ID", "Please enter Device ID.")
            return False

        if not self.get_bag_id():
            messagebox.showwarning("Missing Bag ID", "Please paste Bag ID from dashboard.")
            return False

        return True

    def update_weight_label(self, event=None):
        self.weight_label.config(text=f"{self.weight_var.get():.2f} kg")

    def update_battery_label(self, event=None):
        self.battery_label.config(text=f"{int(float(self.battery_var.get()))}%")

    def update_device_status_label(self):
        if self.device_online:
            self.device_status_label.config(
                text="DEVICE ONLINE",
                bg="#16a34a",
                fg="white",
            )
        else:
            self.device_status_label.config(
                text="DEVICE OFFLINE",
                bg="#dc2626",
                fg="white",
            )

    def calculate_alert(self, weight, is_worn, zip_closed, battery):
        if not zip_closed:
            return "ZIP_OPEN"
        if not is_worn:
            return "BAG_NOT_WORN"
        if weight > 6:
            return "HEAVY_BAG"
        if battery < 30:
            return "LOW_BATTERY"
        return None

    def log(self, message):
        timestamp = datetime.now().strftime("%H:%M:%S")
        self.status_text.insert(tk.END, f"[{timestamp}] {message}\n")
        self.status_text.see(tk.END)

    def explain_supabase_write_error(self, error):
        text = str(error)
        if "row-level security" in text or "ON CONFLICT" in text:
            return (
                f"{error}\n\nRun supabase-telemetry-rls-fix.sql in the "
                "Supabase SQL Editor. It adds the device_status bag_id "
                "unique index and the authenticated simulator write policies."
            )
        if "Unregistered API key" in text:
            return (
                f"{error}\n\nThe configured service key is not valid for this "
                "Supabase project. Use a fresh service_role/secret key, or use "
                "SUPABASE_ANON_KEY with SIMULATOR_AUTH_EMAIL and "
                "SIMULATOR_AUTH_PASSWORD."
            )
        return text

    # ------------------------------------------------------------
    # Supabase functions
    # ------------------------------------------------------------

    def check_bag_id(self):
        if not self.get_bag_id():
            messagebox.showwarning("Missing Bag ID", "Please paste Bag ID first.")
            return

        try:
            response = (
                supabase.table("bags")
                .select("*")
                .eq("id", self.get_bag_id())
                .maybe_single()
                .execute()
            )

            bag = response.data

            if not bag:
                self.log("Bag ID check failed. No bag found with this ID.")
                messagebox.showerror("Bag Not Found", "No bag found with this Bag ID.")
                return

            self.log("Bag ID verified successfully:")
            self.log(f"Bag Code: {bag.get('bag_code')}")
            self.log(f"Child Name: {bag.get('child_name')}")
            self.log(f"Parent Name: {bag.get('parent_name')}")
            messagebox.showinfo(
                "Bag Verified",
                f"Bag Code: {bag.get('bag_code')}\n"
                f"Child Name: {bag.get('child_name')}\n"
                f"Parent Name: {bag.get('parent_name')}",
            )

        except Exception as e:
            self.log(f"ERROR checking Bag ID: {e}")
            messagebox.showerror("Supabase Error", str(e))

    def update_status_in_supabase(self, is_online):
        if not self.validate_basic_fields():
            return False

        now = self.now_iso()
        payload = {
            "device_id": self.get_device_id(),
            "bag_id": self.get_bag_id(),
            "is_online": is_online,
            "last_seen": now,
            "updated_at": now,
        }

        try:
            supabase.table("device_status").upsert(payload, on_conflict="bag_id").execute()
        except Exception as first_error:
            # Some existing schemas use device_id as the unique key instead of bag_id.
            try:
                supabase.table("device_status").upsert(payload, on_conflict="device_id").execute()
            except Exception as second_error:
                raise RuntimeError(self.explain_supabase_write_error(first_error)) from second_error
        return True

    def build_telemetry_payload(self):
        latitude = float(self.latitude_var.get())
        longitude = float(self.longitude_var.get())

        if self.random_gps_var.get():
            latitude += random.uniform(-0.001, 0.001)
            longitude += random.uniform(-0.001, 0.001)

            self.latitude_var.set(round(latitude, 6))
            self.longitude_var.set(round(longitude, 6))

        weight = round(float(self.weight_var.get()), 2)
        battery = int(float(self.battery_var.get()))
        is_worn = bool(self.is_worn_var.get())
        zip_closed = bool(self.zip_closed_var.get())

        alert_type = self.calculate_alert(weight, is_worn, zip_closed, battery)

        payload = {
            "bag_id": self.get_bag_id(),
            "device_id": self.get_device_id(),
            "latitude": round(latitude, 6),
            "longitude": round(longitude, 6),
            "weight_kg": weight,
            "is_worn": is_worn,
            "zip_closed": zip_closed,
            "battery_percent": battery,
            "alert_type": alert_type,
        }

        return payload

    def send_to_supabase(self):
        if not self.validate_basic_fields():
            return

        if not self.device_online:
            self.log("Cannot send telemetry. Device is OFFLINE. Press Turn ON first.")
            return

        try:
            payload = self.build_telemetry_payload()

            supabase.table("telemetry").insert(payload).execute()

            # Update online heartbeat/last seen after every telemetry message
            self.update_status_in_supabase(True)

            self.log("Telemetry sent to Supabase:")
            self.log(str(payload))
            self.log("-" * 100)

        except Exception as e:
            message = self.explain_supabase_write_error(e)
            self.log(f"ERROR sending telemetry: {message}")
            messagebox.showerror("Supabase Error", message)

    # ------------------------------------------------------------
    # Device controls
    # ------------------------------------------------------------

    def turn_device_on(self):
        if not self.validate_basic_fields():
            return

        try:
            # Optional check: verify bag exists before turning ON
            response = (
                supabase.table("bags")
                .select("id")
                .eq("id", self.get_bag_id())
                .maybe_single()
                .execute()
            )

            if not response.data:
                self.log("Cannot turn ON. Bag ID does not exist in Supabase.")
                messagebox.showerror(
                    "Invalid Bag ID",
                    "This Bag ID does not exist. Create/copy Bag ID from dashboard.",
                )
                return

            self.device_online = True
            self.update_device_status_label()
            self.update_status_in_supabase(True)

            self.log("Device turned ON.")
            self.log(f"Device ID: {self.get_device_id()}")
            self.log(f"Bag ID: {self.get_bag_id()}")

        except Exception as e:
            message = self.explain_supabase_write_error(e)
            self.log(f"ERROR turning ON: {message}")
            messagebox.showerror("Supabase Error", message)

    def turn_device_off(self):
        try:
            self.stop_auto_send()

            if self.validate_basic_fields():
                self.update_status_in_supabase(False)

            self.device_online = False
            self.update_device_status_label()
            self.log("Device turned OFF. Status sent to Supabase.")

        except Exception as e:
            self.log(f"ERROR turning OFF: {e}")
            messagebox.showerror("Supabase Error", str(e))

    def on_close(self):
        try:
            self.auto_running = False

            if self.device_online:
                try:
                    self.update_status_in_supabase(False)
                    self.log("Window closing. Device marked OFFLINE in Supabase.")
                except Exception as e:
                    print("Could not send offline status:", e)

            self.device_online = False
            self.root.destroy()

        except Exception as e:
            print("Error during close:", e)
            self.root.destroy()

    # ------------------------------------------------------------
    # Send controls
    # ------------------------------------------------------------

    def send_once(self):
        self.send_to_supabase()

    def start_auto_send(self):
        if not self.validate_basic_fields():
            return

        if not self.device_online:
            self.log("Cannot start auto send. Device is OFFLINE. Press Turn ON first.")
            return

        if self.auto_running:
            self.log("Auto send is already running.")
            return

        self.auto_running = True
        self.log("Auto send started.")

        self.auto_thread = threading.Thread(target=self.auto_send_loop, daemon=True)
        self.auto_thread.start()

    def stop_auto_send(self):
        if self.auto_running:
            self.auto_running = False
            self.log("Auto send stopped.")

    def auto_send_loop(self):
        while self.auto_running:
            self.send_to_supabase()

            try:
                interval = int(self.interval_var.get())
                if interval <= 0:
                    interval = 5
            except ValueError:
                interval = 5

            time.sleep(interval)

    def randomize_data(self):
        self.weight_var.set(round(random.uniform(2.0, 7.5), 2))
        self.battery_var.set(random.randint(20, 100))
        self.is_worn_var.set(random.choice([True, True, True, False]))
        self.zip_closed_var.set(random.choice([True, True, True, False]))

        self.update_weight_label()
        self.update_battery_label()

        self.log("Random data generated.")


# ============================================================
# Run GUI
# ============================================================

if __name__ == "__main__":
    root = tk.Tk()
    app = SmartBagSimulator(root)
    root.mainloop()

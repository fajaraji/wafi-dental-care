ALTER TABLE bookings ADD COLUMN duration_minutes INTEGER NOT NULL DEFAULT 30;
ALTER TABLE bookings ADD COLUMN checkout_url TEXT;
CREATE UNIQUE INDEX patient_phone ON patients(phone);
CREATE INDEX booking_availability ON bookings(doctor_id,booking_date,status);
CREATE TRIGGER protect_appointment_insert BEFORE INSERT ON bookings
WHEN NEW.status IN ('pending','confirmed','in_progress','completed') AND EXISTS (
 SELECT 1 FROM bookings b WHERE b.doctor_id=NEW.doctor_id AND b.booking_date=NEW.booking_date
 AND b.status IN ('pending','confirmed','in_progress','completed')
 AND time(b.time_slot) < time(NEW.time_slot,'+' || NEW.duration_minutes || ' minutes')
 AND time(NEW.time_slot) < time(b.time_slot,'+' || b.duration_minutes || ' minutes')
) BEGIN SELECT RAISE(ABORT,'slot occupied'); END;
CREATE TRIGGER protect_appointment_update BEFORE UPDATE OF status,doctor_id,booking_date,time_slot,duration_minutes ON bookings
WHEN NEW.status IN ('pending','confirmed','in_progress','completed') AND EXISTS (
 SELECT 1 FROM bookings b WHERE b.id<>NEW.id AND b.doctor_id=NEW.doctor_id AND b.booking_date=NEW.booking_date
 AND b.status IN ('pending','confirmed','in_progress','completed')
 AND time(b.time_slot) < time(NEW.time_slot,'+' || NEW.duration_minutes || ' minutes')
 AND time(NEW.time_slot) < time(b.time_slot,'+' || b.duration_minutes || ' minutes')
) BEGIN SELECT RAISE(ABORT,'slot occupied'); END;

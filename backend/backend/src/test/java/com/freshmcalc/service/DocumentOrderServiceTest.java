package com.freshmcalc.service;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.lang.reflect.Method;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;

/** Delivery dates count working days only (Monday to Friday). */
class DocumentOrderServiceTest {

    private static LocalDate addWorkingDays(LocalDate from, int days) throws Exception {
        Method m = Class.forName("com.freshmcalc.domain.service.DocumentOrderService")
            .getDeclaredMethod("addWorkingDays", LocalDate.class, int.class);
        m.setAccessible(true);
        return (LocalDate) m.invoke(null, from, days);
    }

    @Test
    void fourWorkingDaysFromMondayIsFriday() throws Exception {
        assertEquals(LocalDate.of(2026, 11, 13), addWorkingDays(LocalDate.of(2026, 11, 9), 4));
    }

    @Test
    void weekendsAreSkipped() throws Exception {
        // Thursday 12 Nov + 4 working days = Wednesday 18 Nov
        assertEquals(LocalDate.of(2026, 11, 18), addWorkingDays(LocalDate.of(2026, 11, 12), 4));
    }

    @Test
    void startingOnASaturdayCountsFromMonday() throws Exception {
        // Saturday 14 Nov + 1 working day = Monday 16 Nov
        assertEquals(LocalDate.of(2026, 11, 16), addWorkingDays(LocalDate.of(2026, 11, 14), 1));
    }
}

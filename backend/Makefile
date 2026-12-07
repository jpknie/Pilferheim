CPPFLAGS += -I.
CFLAGS ?= -std=c11 -Wall -Wextra -Wpedantic
LDLIBS += -lwebsockets -ljansson

BACKEND_OBJS := main.o websocket.o message.o state.o
TEST_SOURCES := $(wildcard test/test_*.c test/*/test_*.c)
TEST_BINS := $(TEST_SOURCES:.c=)

.PHONY: all test clean

all: pilferheim-backend

pilferheim-backend: $(BACKEND_OBJS)
	$(CC) $(LDFLAGS) -o $@ $^ $(LDLIBS)

main.o: src/main.c include/net/websocket.h
	$(CC) $(CPPFLAGS) $(CFLAGS) -c $< -o $@

websocket.o: src/net/websocket.c include/net/websocket.h include/protocol/message.h
	$(CC) $(CPPFLAGS) $(CFLAGS) -c $< -o $@

message.o: src/protocol/message.c include/protocol/message.h
	$(CC) $(CPPFLAGS) $(CFLAGS) -c $< -o $@

state.o: src/game/state.c include/game/state.h
	$(CC) $(CPPFLAGS) $(CFLAGS) -c $< -o $@

test: $(TEST_BINS)
ifeq ($(strip $(TEST_BINS)),)
	@echo "No tests found under test/."
else
	@set -e; for test in $(TEST_BINS); do ./$$test; done
endif

test/protocol/test_message: message.o include/protocol/message.h

test/%: test/%.c
	$(CC) $(CPPFLAGS) $(CFLAGS) $(LDFLAGS) -o $@ $(filter %.c %.o,$^) $(LDLIBS)

clean:
	$(RM) $(BACKEND_OBJS) pilferheim-backend $(TEST_BINS)

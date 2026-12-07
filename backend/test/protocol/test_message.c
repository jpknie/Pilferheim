#include <include/protocol/message.h>

#include <assert.h>
#include <jansson.h>
#include <stdlib.h>
#include <string.h>

static void check_command(const char *text, const char *target, const char *action)
{
    char *reply;
    assert(message_handle(text, strlen(text), &reply) == MESSAGE_OK);
    assert(reply != NULL);

    json_t *response = json_loads(reply, JSON_REJECT_DUPLICATES, NULL);
    assert(response != NULL);
    assert(json_object_size(response) == 6);
    assert(strcmp(json_string_value(json_object_get(response, "type")), "error") == 0);
    assert(strcmp(json_string_value(json_object_get(response, "target")), target) == 0);
    assert(strcmp(json_string_value(json_object_get(response, "action")), action) == 0);
    assert(strcmp(json_string_value(json_object_get(response, "reply_to")), "m\"1") == 0);
    assert(json_string_length(json_object_get(response, "message_id")) > 0);
    assert(strcmp(json_string_value(json_object_get(json_object_get(response, "data"), "code")),
                  "not_implemented") == 0);
    json_decref(response);
    free(reply);
}

static void check_rejected(const char *text, message_result_t expected)
{
    char *reply;
    assert(message_handle(text, strlen(text), &reply) == expected);
    assert(reply == NULL);
}

int main(void)
{
    check_command("{\"message_id\":\"m\\\"1\",\"type\":\"command\",\"target\":\"lobby\","
                  "\"action\":\"join\",\"data\":{\"name\":\"Jani\"}}", "lobby", "join");
    check_command("{\"message_id\":\"m\\\"1\",\"type\":\"command\",\"target\":\"turn\","
                  "\"action\":\"end_turn\",\"data\":{}}", "turn", "end_turn");
    check_rejected("{\"type\":", MESSAGE_INVALID_JSON);
    check_rejected("{\"type\":\"end_turn\",\"payload\":{}}", MESSAGE_INVALID_FORMAT);
    check_rejected("{\"message_id\":\"m1\",\"type\":\"event\",\"target\":\"turn\","
                   "\"action\":\"end_turn\",\"data\":{}}", MESSAGE_INVALID_FORMAT);
    check_rejected("{\"message_id\":\"m1\",\"type\":\"command\",\"target\":\"lobby\","
                   "\"action\":\"end_turn\",\"data\":{}}", MESSAGE_UNKNOWN_TYPE);
    check_rejected("{\"message_id\":\"m1\",\"type\":\"command\",\"target\":\"player\","
                   "\"action\":\"move\",\"data\":{\"x\":0.5,\"y\":2}}", MESSAGE_INVALID_FORMAT);
    return 0;
}

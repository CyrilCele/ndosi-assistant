import logging

from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .serializers import AssistantQuestionSerializer
from .services import AssistantServiceError, ask_assistant


logger = logging.getLogger(__name__)


class AssistantAskView(APIView):
    permission_classes = [IsAuthenticated]
    throttle_scope = "assistant"

    def post(self, request):
        serializer = AssistantQuestionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        data = serializer.validated_data

        try:
            result = ask_assistant(
                user=request.user,
                question=data["question"],
                project_id=data.get("project_id"),
                category_id=data.get("category_id"),
            )
            return Response(result, status=status.HTTP_200_OK)

        except AssistantServiceError as exc:
            logger.warning("Assistant request could not be completed: %s", exc)
            return Response(
                {"error": str(exc)},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
